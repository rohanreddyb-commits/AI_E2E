import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { EventEmitter } from 'events';
import { 
  broadcastLogToWebSocket, 
  broadcastScreencastToWebSocket,
  broadcastConsoleToWebSocket,
  broadcastNetworkToWebSocket
} from '../ws/liveLog.js';
import { finalizeRun } from './reporter.js';
import db from '../db/postgres.js';
import { RetryManager } from './retry-manager.js';

export const activeProcesses = new Map<string, ChildProcess>();

// In-memory queue manager for test runs
class ExecutionManager extends EventEmitter {
  private runs = new Map<string, {
    status: 'queued' | 'running' | 'paused' | 'cancelled' | 'completed',
    specs: string[],
    currentIndex: number,
    slowMo: number,
    currentProc: ChildProcess | null
  }>();
  private retryManager: RetryManager;

  constructor() {
    super();
    this.retryManager = new RetryManager({
      maxRetries: 3,
      backoff: 'exponential',
      initialDelay: 1000,
      maxDelay: 10000
    });
  }

  getActiveRunCount() {
    return this.runs.size;
  }

  async startRun(runId: string, slowMo: number) {
    if (this.runs.has(runId)) {
      console.warn(`[Executor] Run ${runId} already active`);
      return;
    }

    const rootDir = path.resolve(__dirname, '../../');
    const testsDir = path.resolve(rootDir, 'generated-tests', `run-${runId}`);
    
    if (!fs.existsSync(testsDir)) {
      console.error(`Tests directory not found for run ${runId}`);
      await finalizeRun(runId, 1);
      return;
    }

    const specs = fs.readdirSync(testsDir).filter(f => f.endsWith('.spec.ts'));
    if (specs.length === 0) {
      console.log(`No specs found for run ${runId}`);
      await finalizeRun(runId, 0);
      return;
    }

    db.prepare('UPDATE runs SET status = ? WHERE id = ?').run('running', runId);

    this.runs.set(runId, {
      status: 'running',
      specs,
      currentIndex: 0,
      slowMo,
      currentProc: null
    });

    this.emit('runStarted', { runId });
    this.executeNext(runId);
  }

  pauseRun(runId: string) {
    const run = this.runs.get(runId);
    if (run && run.status === 'running') {
      run.status = 'paused';
      broadcastLogToWebSocket(runId, `\n--- RUN PAUSED ---\n`);
      db.prepare('UPDATE runs SET status = ? WHERE id = ?').run('paused', runId);
      const lockPath = path.resolve(__dirname, '../../reports', `run-${runId}`, 'pause.lock');
      fs.writeFileSync(lockPath, 'paused');
    }
  }

  resumeRun(runId: string) {
    const run = this.runs.get(runId);
    if (run && run.status === 'paused') {
      run.status = 'running';
      broadcastLogToWebSocket(runId, `\n--- RUN RESUMED ---\n`);
      db.prepare('UPDATE runs SET status = ? WHERE id = ?').run('running', runId);
      const lockPath = path.resolve(__dirname, '../../reports', `run-${runId}`, 'pause.lock');
      if (fs.existsSync(lockPath)) {
        fs.unlinkSync(lockPath);
      }
      if (!run.currentProc) {
        this.executeNext(runId);
      }
    }
  }

  cancelRun(runId: string) {
    const run = this.runs.get(runId);
    if (run) {
      run.status = 'cancelled';
      broadcastLogToWebSocket(runId, `\n--- RUN CANCELLED ---\n`);
      db.prepare('UPDATE runs SET status = ? WHERE id = ?').run('failed', runId);
      
      const lockPath = path.resolve(__dirname, '../../reports', `run-${runId}`, 'pause.lock');
      if (fs.existsSync(lockPath)) {
        fs.unlinkSync(lockPath);
      }
      
      if (run.currentProc) {
        run.currentProc.kill();
      }
      finalizeRun(runId, 1).catch(console.error);
    }
  }

  private async executeNext(runId: string) {
    const run = this.runs.get(runId);
    if (!run) return;

    if (run.status === 'cancelled') return;
    if (run.status === 'paused') {
      run.currentProc = null;
      return;
    }

    if (run.currentIndex >= run.specs.length) {
      run.status = 'completed';
      db.prepare('UPDATE runs SET status = ? WHERE id = ?').run('passed', runId);
      finalizeRun(runId, 0).catch(console.error);
      this.emit('runCompleted', { runId });
      this.runs.delete(runId);
      return;
    }

    const specFile = run.specs[run.currentIndex];
    run.currentIndex++;

    broadcastLogToWebSocket(runId, `\n=== Executing ${specFile} (${run.currentIndex}/${run.specs.length}) ===\n`);

    const executeSpec = async () => {
      return new Promise((resolve, reject) => {
        const rootDir = path.resolve(__dirname, '../../');
        const reportsDir = process.env.REPORTS_DIR ?? './reports';
        const runReportsDir = path.resolve(rootDir, reportsDir, `run-${runId}`);
        if (!fs.existsSync(runReportsDir)) {
          fs.mkdirSync(runReportsDir, { recursive: true });
        }

        const scenarioId = path.basename(specFile, '.spec.ts');
        const consoleLogPath = path.join(runReportsDir, `${scenarioId}_console.log`);
        const networkLogPath = path.join(runReportsDir, `${scenarioId}_network.log`);

        if (fs.existsSync(consoleLogPath)) {
          try { fs.unlinkSync(consoleLogPath); } catch (_) {}
        }
        if (fs.existsSync(networkLogPath)) {
          try { fs.unlinkSync(networkLogPath); } catch (_) {}
        }

        const proc = spawn('npx', [
          'playwright', 'test',
          `generated-tests/run-${runId}/${specFile}`,
          '--reporter=line,json'
        ], {
          cwd: rootDir,
          shell: true,
          env: { 
            ...process.env, 
            PW_SLOW_MO: String(run.slowMo),
            PW_RUN_ID: runId,
            PLAYWRIGHT_JSON_OUTPUT_FILE: path.join(runReportsDir, `${scenarioId}_report.json`)
          },
        });

        run.currentProc = proc;
        activeProcesses.set(runId, proc);

        let stdoutLineBuffer = '';

        proc.stdout.on('data', (chunk) => {
          const chunkStr = chunk.toString();
          stdoutLineBuffer += chunkStr;

          let lineEndIdx;
          while ((lineEndIdx = stdoutLineBuffer.indexOf('\n')) !== -1) {
            const line = stdoutLineBuffer.slice(0, lineEndIdx).replace(/\r$/, '');
            stdoutLineBuffer = stdoutLineBuffer.slice(lineEndIdx + 1);

            const screencastIdx = line.indexOf('SCREENCAST_FRAME:');
            const consoleIdx = line.indexOf('CONSOLE_LOG:');
            const networkIdx = line.indexOf('NETWORK_LOG:');

            if (screencastIdx !== -1) {
              const base64 = line.substring(screencastIdx + 'SCREENCAST_FRAME:'.length).trim();
              broadcastScreencastToWebSocket(runId, base64);
            } else if (consoleIdx !== -1) {
              const content = line.substring(consoleIdx + 'CONSOLE_LOG:'.length).trim();
              broadcastConsoleToWebSocket(runId, content);
              fs.appendFileSync(consoleLogPath, content + '\n');
            } else if (networkIdx !== -1) {
              const content = line.substring(networkIdx + 'NETWORK_LOG:'.length).trim();
              broadcastNetworkToWebSocket(runId, content);
              fs.appendFileSync(networkLogPath, content + '\n');
            } else {
              if (line.trim()) {
                broadcastLogToWebSocket(runId, line + '\n');
              }
            }
          }
        });

        proc.stdout.on('data', (d) => {
          const lines = d.toString().split('\n');
          for (const line of lines) {
            const text = line.trim();
            if (text) console.log(`[Run ${runId}] ${text}`);
          }
        });

        proc.stderr.on('data', (d) => {
          const lines = d.toString().split('\n');
          for (const line of lines) {
            const text = line.trim();
            if (text) console.error(`[Run ${runId} Error] ${text}`);
          }
        });

        proc.on('close', (code) => {
          activeProcesses.delete(runId);
          run.currentProc = null;
          
          if (code !== 0 && run.status !== 'cancelled') {
             reject(new Error(`Test failed with code ${code}.`));
             return;
          }
          resolve(code);
        });
      });
    };

    try {
      const runTimeoutMs = Number(process.env.RUN_TIMEOUT_MS || '600000'); // 10 minutes default
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => {
          reject(new Error(`Run ${runId} exceeded execution time limit of ${Math.round(runTimeoutMs / 60000)} minutes`));
        }, runTimeoutMs);
      });

      const executionPromise = this.retryManager.executeWithRetry(
        async () => {
          return await executeSpec();
        },
        {
          shouldRetry: (error) => {
            const message = error.message.toLowerCase();
            return message.includes('timeout') ||
                   message.includes('connection') ||
                   message.includes('network') ||
                   message.includes('ecoconnection');
          },
          onRetry: (attempt, error) => {
            console.log(`[Executor] Retry ${attempt} for run ${runId} spec ${specFile}:`, error.message);
            broadcastLogToWebSocket(runId, `--- RETRYING TEST (Attempt ${attempt}) ---\n`);
            this.emit('retry', { runId, attempt, error: error.message });
          }
        }
      );

      await Promise.race([executionPromise, timeoutPromise]);
      this.executeNext(runId); // success, go to next
    } catch (error: any) {
      if (run.currentProc) {
        try {
          run.currentProc.kill('SIGTERM');
        } catch (_) {
          run.currentProc.kill();
        }
      }
      run.status = 'cancelled';
      broadcastLogToWebSocket(runId, `--- TEST FAILED, STOPPING RUN: ${error.message} ---\n`);
      db.prepare('UPDATE runs SET status = ? WHERE id = ?').run('failed', runId);
      finalizeRun(runId, 1).catch(console.error);
      this.emit('runFailed', { runId, error });
      this.runs.delete(runId);
    }
  }
}

export const executionManager = new ExecutionManager();

export function runGeneratedTests(runId: string, slowMo: number) {
  executionManager.startRun(runId, slowMo);
  return null;
}

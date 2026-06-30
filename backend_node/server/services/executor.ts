import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { broadcastLogToWebSocket } from '../ws/liveLog.js';
import { finalizeRun } from './reporter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const activeProcesses = new Map<string, ChildProcess>();

/**
 * Runs generated Playwright tests for a run.
 */
export function runGeneratedTests(runId: string, slowMo: number): ChildProcess {
  const rootDir = path.resolve(__dirname, '../../');

  const proc = spawn('npx', [
    'playwright', 'test',
    `generated-tests/run-${runId}/`,
    '--reporter=json',
    `--output=reports/run-${runId}`,
  ], {
    cwd: rootDir,
    shell: true,
    env: { 
      ...process.env, 
      PW_SLOW_MO: String(slowMo) 
    },
  });

  activeProcesses.set(runId, proc);

  let stdoutBuffer = '';

  proc.stdout.on('data', (chunk) => {
    const str = chunk.toString();
    stdoutBuffer += str;
    broadcastLogToWebSocket(runId, str);
  });

  proc.stderr.on('data', (chunk) => {
    broadcastLogToWebSocket(runId, chunk.toString());
  });

  proc.on('close', (code) => {
    activeProcesses.delete(runId);

    // Save JSON report output after stripping potential CLI prefix logs
    try {
      const reportsDir = process.env.REPORTS_DIR ?? './reports';
      const runReportsDir = path.resolve(rootDir, reportsDir, `run-${runId}`);
      if (!fs.existsSync(runReportsDir)) {
        fs.mkdirSync(runReportsDir, { recursive: true });
      }

      let cleanJson = stdoutBuffer.trim();
      const configIdx = stdoutBuffer.indexOf('"config"');
      if (configIdx !== -1) {
        const startIdx = stdoutBuffer.lastIndexOf('{', configIdx);
        const endIdx = stdoutBuffer.lastIndexOf('}');
        if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
          cleanJson = stdoutBuffer.slice(startIdx, endIdx + 1);
        }
      }

      fs.writeFileSync(path.join(runReportsDir, 'report.json'), cleanJson, 'utf8');
    } catch (e) {
      console.error(`Failed to write JSON report file for run ${runId}:`, e);
    }

    finalizeRun(runId, code ?? 0).catch(console.error);
  });

  return proc;
}

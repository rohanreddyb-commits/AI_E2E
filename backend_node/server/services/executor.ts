import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { broadcastLogToWebSocket, broadcastScreencastToWebSocket } from '../ws/liveLog.js';
import { finalizeRun } from './reporter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const activeProcesses = new Map<string, ChildProcess>();

/**
 * Runs generated Playwright tests for a run.
 */
export function runGeneratedTests(runId: string, slowMo: number): ChildProcess {
  const rootDir = path.resolve(__dirname, '../../');
  const reportsDir = process.env.REPORTS_DIR ?? './reports';
  const runReportsDir = path.resolve(rootDir, reportsDir, `run-${runId}`);
  if (!fs.existsSync(runReportsDir)) {
    fs.mkdirSync(runReportsDir, { recursive: true });
  }

  const proc = spawn('npx', [
    'playwright', 'test',
    `generated-tests/run-${runId}/`,
    '--reporter=line',
    '--reporter=json',
    `--output=reports/run-${runId}`,
  ], {
    cwd: rootDir,
    shell: true,
    env: { 
      ...process.env, 
      PW_SLOW_MO: String(slowMo),
      PW_STEP_DELAY: process.env.PW_STEP_DELAY ?? String(slowMo > 0 ? slowMo : 1200),
      PLAYWRIGHT_JSON_OUTPUT_NAME: path.join(runReportsDir, 'report.json'),
    },
  });

  activeProcesses.set(runId, proc);

  let stdoutBuffer = '';
  let stdoutLineBuffer = '';

  proc.stdout.on('data', (chunk) => {
    const chunkStr = chunk.toString();
    stdoutLineBuffer += chunkStr;

    let lineEndIdx;
    while ((lineEndIdx = stdoutLineBuffer.indexOf('\n')) !== -1) {
      const line = stdoutLineBuffer.slice(0, lineEndIdx).replace(/\r$/, '');
      stdoutLineBuffer = stdoutLineBuffer.slice(lineEndIdx + 1);

      if (line.startsWith('SCREENCAST_FRAME:')) {
        const base64 = line.substring('SCREENCAST_FRAME:'.length).trim();
        broadcastScreencastToWebSocket(runId, base64);
      } else {
        stdoutBuffer += line + '\n';
        broadcastLogToWebSocket(runId, line + '\n');
      }
    }
  });

  proc.stderr.on('data', (chunk) => {
    broadcastLogToWebSocket(runId, chunk.toString());
  });

  proc.on('close', (code) => {
    activeProcesses.delete(runId);

    // Verify/write JSON report file
    try {
      const reportJsonPath = path.join(runReportsDir, 'report.json');
      if (!fs.existsSync(reportJsonPath)) {
        let cleanJson = stdoutBuffer.trim();
        const configIdx = stdoutBuffer.indexOf('"config"');
        if (configIdx !== -1) {
          const startIdx = stdoutBuffer.lastIndexOf('{', configIdx);
          const endIdx = stdoutBuffer.lastIndexOf('}');
          if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
            cleanJson = stdoutBuffer.slice(startIdx, endIdx + 1);
          }
        }
        fs.writeFileSync(reportJsonPath, cleanJson, 'utf8');
      }
    } catch (e) {
      console.error(`Failed to write JSON report file for run ${runId}:`, e);
    }

    finalizeRun(runId, code ?? 0).catch(console.error);
  });

  return proc;
}

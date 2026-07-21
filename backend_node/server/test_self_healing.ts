import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './db/postgres.js';
import { compileFlowToPlaywright } from './services/flow-engine/compiler.js';
import { spawn } from 'child_process';
import net from 'net';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 9090;

function isPortInUse(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer()
      .once('error', (err: any) => {
        if (err.code === 'EADDRINUSE') {
          resolve(true);
        } else {
          resolve(false);
        }
      })
      .once('listening', () => {
        server.once('close', () => resolve(false)).close();
      })
      .listen(port);
  });
}

// 1. Create local mock web server rendering the page
const mockServer = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(`
    <!DOCTYPE html>
    <html>
    <head><title>Self Healing Sandbox</title></head>
    <body>
      <h1>Sandbox Page</h1>
      <p>This button has a changed selector.</p>
      <button id="healed-btn-new" onclick="document.body.innerHTML += '<p id=click-success>Click registered successfully!</p>'">Click Me</button>
    </body>
    </html>
  `);
});

const runId = 'self-healing-run';
const flowId = 'self-healing-flow';

async function executeTest() {
  // Start backend API server dynamically if it's not already running
  let apiServerInstance: any = null;
  let wsServerInstance: any = null;
  const backendInUse = await isPortInUse(8000);
  if (!backendInUse) {
    console.log('[Verification Agent] Port 8000 is free. Starting backend API server dynamically...');
    const backend = await import('./index.js');
    apiServerInstance = backend.server;
    wsServerInstance = backend.wsHttpServer;
    await new Promise(resolve => setTimeout(resolve, 2000));
  } else {
    console.log('[Verification Agent] Backend API server is already running on port 8000.');
  }

  // 1.5 Setup sandbox tables if not exists
  console.log('[Verification Agent] Initializing verification sandbox table schema...');
  try {
    await db.exec(`ALTER TABLE runs ADD COLUMN url VARCHAR(255);`);
  } catch (_) {}
  
  await db.exec(`
    CREATE TABLE IF NOT EXISTS test_flows (
      id VARCHAR(255) PRIMARY KEY,
      run_id VARCHAR(255),
      name VARCHAR(255),
      description TEXT,
      status VARCHAR(50)
    );

    CREATE TABLE IF NOT EXISTS flow_steps (
      id VARCHAR(255) PRIMARY KEY,
      flow_id VARCHAR(255),
      block_type VARCHAR(100),
      description TEXT,
      target_selector VARCHAR(255),
      value TEXT,
      assertion TEXT,
      order_index INTEGER
    );
  `);

  // 2. Clear old mock data and seed PostgreSQL database
  console.log('[Verification Agent] Seeding PostgreSQL database sandbox variables...');
  await db.prepare("DELETE FROM runs WHERE id = ?").run(runId);
  await db.prepare("DELETE FROM test_flows WHERE id = ?").run(flowId);
  await db.prepare("DELETE FROM flow_steps WHERE flow_id = ?").run(flowId);

  await db.prepare(`
    INSERT INTO runs (id, url, status)
    VALUES (?, ?, 'idle')
  `).run(runId, `http://localhost:${PORT}`);

  await db.prepare(`
    INSERT INTO test_flows (id, run_id, name, description, status)
    VALUES (?, ?, 'Self Healing Verification Flow', 'Tests automatic selector recovery', 'draft')
  `).run(flowId, runId);

  await db.prepare(`
    INSERT INTO flow_steps (id, flow_id, block_type, description, target_selector, value, assertion, order_index)
    VALUES (?, ?, 'navigate', 'Navigate to local sandbox page', null, ?, null, 0)
  `).run('step_0', flowId, `http://localhost:${PORT}`);

  await db.prepare(`
    INSERT INTO flow_steps (id, flow_id, block_type, description, target_selector, value, assertion, order_index)
    VALUES (?, ?, 'click', 'Click on the Click Me button', '#target-btn', null, null, 1)
  `).run('step_1', flowId);

  // 3. Compile flow to Playwright spec code
  console.log('[Verification Agent] Compiling visual flow steps to spec...');
  const flow = await db.prepare('SELECT * FROM test_flows WHERE id = ?').get(flowId) as any;
  const steps = await db.prepare('SELECT * FROM flow_steps WHERE flow_id = ? ORDER BY order_index ASC').all(flowId) as any[];
  flow.steps = steps;

  const specCode = compileFlowToPlaywright(flow);
  const testsDir = path.resolve(__dirname, '../generated-tests');
  const runDir = path.resolve(testsDir, `run-${runId}`);

  if (!fs.existsSync(runDir)) {
    fs.mkdirSync(runDir, { recursive: true });
  }

  const legacyTestCase = `
  test('legacy-positional-signature', async ({ page }) => {
    test.setTimeout(90000); // 90s timeout for self-healing tests
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting legacy positional signature test case');
    await page.goto('http://localhost:${PORT}');
    await executeActionWithHealing(page, 'step_1', 'click', '#target-btn', '', runId);
  });
});
`;
  const finalSpecCode = specCode.trim().replace(/\}\);\s*$/, legacyTestCase);

  fs.writeFileSync(path.join(runDir, `${flowId}.spec.ts`), finalSpecCode, 'utf8');
  console.log('[Verification Agent] Compiled spec written to:', path.join(runDir, `${flowId}.spec.ts`));

  // 4. Start local web server and run Playwright execution
  console.log('[Verification Agent] Starting mock web server on port', PORT);
  mockServer.listen(PORT, () => {
    console.log('[Verification Agent] Mock server running. Triggering Playwright runner...');

    const proc = spawn('npx', [
      'playwright', 'test',
      `generated-tests/run-${runId}/`,
      '--reporter=list'
    ], {
      cwd: path.resolve(__dirname, '../'),
      shell: true,
      env: {
        ...process.env,
        PW_RUN_ID: runId,
        PW_HEADLESS: 'true'
      }
    });

    proc.stdout.on('data', (d) => {
      const lines = d.toString().split('\n');
      for (const line of lines) {
        const text = line.trim();
        if (text) console.log(`[Playwright Output] ${text}`);
      }
    });

    proc.stderr.on('data', (d) => {
      const text = d.toString().trim();
      if (text) console.error(`[Playwright Error] ${text}`);
    });

    proc.on('close', (code) => {
      console.log('[Verification Agent] Playwright process exited with code', code);
      
      // Close local mock web server
      mockServer.close(async () => {
        console.log('[Verification Agent] Mock web server stopped.');
        
        if (apiServerInstance) {
          console.log('[Verification Agent] Stopping dynamically started backend API server...');
          apiServerInstance.close();
        }
        if (wsServerInstance) {
          console.log('[Verification Agent] Stopping dynamically started WebSocket server...');
          wsServerInstance.close();
        }
        
        // 5. Query DB to verify that Step 1 has been healed to "#healed-btn-new"
        const step = await db.prepare('SELECT target_selector FROM flow_steps WHERE id = ?').get('step_1') as any;
        console.log('[Verification Agent] Database selector check for step_1:', step?.target_selector);

        if (step?.target_selector && step.target_selector.includes('healed-btn-new')) {
          console.log('\n===============================================================');
          console.log('[Agent Result] SUCCESS: Selector successfully healed and updated to semantic locator in PostgreSQL!');
          console.log('===============================================================\n');
          process.exit(0);
        } else {
          console.error('\n===============================================================');
          console.error('[Agent Result] FAIL: Database selector was not updated. Contained:', step?.target_selector);
          console.error('===============================================================\n');
          process.exit(1);
        }
      });
    });
  });
}

executeTest().catch(console.error);

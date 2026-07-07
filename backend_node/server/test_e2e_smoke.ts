import { WebSocket } from 'ws';

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function smokeTest() {
  console.log("=== STARTING END-TO-END SMOKE TEST ===");
  const serverUrl = 'http://localhost:8000';
  const wsUrl = 'ws://localhost:8000';

  // 1. Send POST /api/run to trigger test run
  console.log("\n1. Triggering test run via POST /api/run...");
  const runPayload = {
    url: 'https://opensource-demo.orangehrmlive.com/web/index.php/dashboard/index',
    auth: {
      mode: 'manual',
      credentials: {
        username: 'Admin',
        password: 'admin123'
      },
      login_url: 'https://opensource-demo.orangehrmlive.com/web/index.php/auth/login'
    },
    scope: ['ui_ux', 'functional', 'content', 'flow'],
    slowMo: 10
  };

  const response = await fetch(`${serverUrl}/api/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(runPayload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to start run: ${response.status} ${response.statusText} - Body: ${errorText}`);
  }

  const { runId, scenarios } = (await response.json()) as { runId: string; scenarios: any[] };
  console.log(`Success! Started run. Run ID: ${runId}`);
  console.log(`Scenarios Generated (${scenarios.length}):`);
  for (const s of scenarios) {
    console.log(` - [${s.type}] ${s.name} (${s.priority})`);
  }

  // 2. Connect to WebSocket to listen for live execution logs
  console.log(`\n2. Connecting WebSocket for live execution logs...`);
  const ws = new WebSocket(wsUrl);
  
  ws.on('open', () => {
    console.log("WebSocket connection established. Streaming logs:");
  });

  ws.on('message', (data) => {
    try {
      const packet = JSON.parse(data.toString());
      if (packet.runId === runId) {
        console.log(`[WS LOG]: ${packet.log.trim()}`);
      }
    } catch {
      // Ignored for non-JSON lines
    }
  });

  // 3. Poll GET /api/run/:id until run is complete
  console.log(`\n3. Polling run status...`);
  let isDone = false;
  let attempts = 0;
  
  while (!isDone && attempts < 40) {
    attempts++;
    await delay(3000); // Poll every 3 seconds

    const statusRes = await fetch(`${serverUrl}/api/run/${runId}`);
    if (!statusRes.ok) {
      console.error(`Failed to poll status: ${statusRes.status}`);
      continue;
    }

    const runDetails = (await statusRes.json()) as any;
    console.log(`[Poll #${attempts}] Status: ${runDetails.status}`);

    if (runDetails.status === 'completed' || runDetails.status === 'failed') {
      isDone = true;
      console.log(`Run finished! Completed At: ${runDetails.completed_at}`);
      console.log("Run Summary:", JSON.stringify(runDetails.summary_json, null, 2));
      break;
    }
  }

  // 4. Close WS connection
  ws.close();

  // 5. Query bugs
  console.log(`\n4. Checking for bug reports...`);
  const bugsRes = await fetch(`${serverUrl}/api/run/${runId}/bugs`);
  if (bugsRes.ok) {
    const bugs = (await bugsRes.json()) as any[];
    console.log(`Bug Reports found: ${bugs.length}`);
    for (const b of bugs) {
      console.log(`-----------------------------------------------`);
      console.log(`Test: ${b.test_name}`);
      console.log(`Root Cause: ${b.root_cause}`);
      console.log(`Steps: ${b.steps}`);
      console.log(`Fix: ${b.fix}`);
    }
  }

  console.log("\n=== END-TO-END SMOKE TEST CONCLUDED ===");
}

smokeTest().catch((e) => {
  console.error("Smoke test failed:", e);
  process.exit(1);
});

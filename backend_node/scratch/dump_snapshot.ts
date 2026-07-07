import { createMcpSession } from '../server/services/mcpClient.js';
import fs from 'fs';
import path from 'path';

async function test() {
  console.log("Connecting to MCP...");
  const mcp = await createMcpSession();
  console.log("Navigating...");
  await mcp.callTool({ name: 'browser_navigate', arguments: { url: 'https://opensource-demo.orangehrmlive.com/web/index.php/auth/login' } });
  console.log("Waiting 5 seconds for page settle...");
  await new Promise(r => setTimeout(r, 5000));
  console.log("Taking snapshot...");
  const snap = await mcp.callTool({ name: 'browser_snapshot', arguments: {} });
  const scratchDir = path.resolve('./scratch');
  if (!fs.existsSync(scratchDir)) {
    fs.mkdirSync(scratchDir, { recursive: true });
  }
  fs.writeFileSync(path.join(scratchDir, 'snap.json'), JSON.stringify(snap, null, 2), 'utf8');
  console.log("Saved snapshot!");
  await mcp.close();
}

test().catch(console.error);

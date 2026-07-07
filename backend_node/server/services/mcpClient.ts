import { createConnection } from '@playwright/mcp';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

/**
 * Creates and connects a new programmatic Playwright MCP browser session.
 */
export async function createMcpSession(authStatePath?: string, initScript?: string): Promise<Client> {
  const contextOptions: any = {
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    hasTouch: false,
  };

  if (authStatePath) contextOptions.storageState = authStatePath;

  const baseInitScript = initScript || '';
  contextOptions.initScript = `
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    ${baseInitScript}
  `;

  const connection = await createConnection({
    browser: {
      browserName: 'chromium',
      isolated: true,
      launchOptions: { headless: true },
      contextOptions,
    },
  });

  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client(
    { name: 'agentic-tester', version: '1.0.0' },
    { capabilities: {} }
  );

  // Wrap client callTool to inject a default 60-second timeout
  const originalCallTool = client.callTool.bind(client);
  client.callTool = async (params: any, schemaOrOptions?: any, options?: any) => {
    const actualOptions = options || (schemaOrOptions && typeof schemaOrOptions.safeParse !== 'function' ? schemaOrOptions : undefined);
    const actualSchema = schemaOrOptions && typeof schemaOrOptions.safeParse === 'function' ? schemaOrOptions : undefined;
    return await originalCallTool(params, actualSchema, { timeout: 60000, ...actualOptions });
  };

  await connection.connect(serverTransport);
  await client.connect(clientTransport);

  // Wrap client close to ensure the Playwright connection is also terminated cleanly
  const originalClose = client.close.bind(client);
  client.close = async () => {
    await originalClose();
    await connection.close();
  };

  return client;
}

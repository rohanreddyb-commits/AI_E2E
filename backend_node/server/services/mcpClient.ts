import { createConnection } from '@playwright/mcp';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

/**
 * Creates and connects a new programmatic Playwright MCP browser session.
 */
export async function createMcpSession(authStatePath?: string, initScript?: string): Promise<Client> {
  const contextOptions: any = {};
  if (authStatePath) contextOptions.storageState = authStatePath;
  if (initScript) contextOptions.initScript = initScript;

  const connection = await createConnection({
    browser: {
      browserName: 'chromium',
      isolated: true,
      launchOptions: { headless: true },
      contextOptions: Object.keys(contextOptions).length > 0 ? contextOptions : undefined,
    },
  });

  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client(
    { name: 'agentic-tester', version: '1.0.0' },
    { capabilities: {} }
  );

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

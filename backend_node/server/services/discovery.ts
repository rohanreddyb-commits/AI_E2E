import { createMcpSession } from './mcpClient.js';
import { performManualLogin, buildJwtInitScript, getSnapshotTree } from '../utils/auth.js';
import { extractFeatures } from '../ml/featureExtractor.js';
import { predictRisk } from '../ml/predictor.js';
import { generateTestPlan } from './planGenerator.js';
import { AuthConfig, TestPlan } from '../models/types.js';

/**
 * Traverses the accessibility tree and flattens it into a list of elements with their depths.
 */
export function parseAccessibilityTree(snapshot: any): any[] {
  const tree = getSnapshotTree(snapshot);
  const elements: any[] = [];

  function traverse(node: any, depth = 0) {
    if (!node) return;

    elements.push({
      ...node,
      depth,
    });

    if (node.children && Array.isArray(node.children)) {
      for (const child of node.children) {
        traverse(child, depth + 1);
      }
    }
  }

  traverse(tree);
  return elements;
}

/**
 * Runs the complete page discovery loop.
 */
export async function runDiscovery(runId: string, url: string, authConfig: AuthConfig): Promise<TestPlan> {
  let initScript: string | undefined;
  if (authConfig.mode === 'jwt' && authConfig.credentials?.token) {
    initScript = buildJwtInitScript(authConfig.credentials.token);
  }

  const mcp = await createMcpSession(authConfig.storageStatePath, initScript);

  try {
    // Navigate to target URL
    await mcp.callTool({ name: 'browser_navigate', arguments: { url } });

    // Handle manual login if configured
    if (authConfig.mode === 'manual' && authConfig.credentials) {
      await performManualLogin(mcp, authConfig.credentials);
    }

    // Capture snapshot, network requests, and console messages
    const rawSnapshot = await mcp.callTool({ name: 'browser_snapshot', arguments: {} });
    const rawNetwork = await mcp.callTool({ name: 'browser_network_requests', arguments: {} });

    // Parse accessibility tree and run ML risk prediction
    const elements = parseAccessibilityTree(rawSnapshot);
    const features = extractFeatures(elements);
    const riskScored = await predictRisk(features);

    // Call plan generator
    const testPlan = await generateTestPlan({
      url,
      snapshot: rawSnapshot,
      networkRequests: rawNetwork,
      riskScored,
      scope: authConfig.scope,
      userPrompt: authConfig.additionalPrompt,
    });

    return testPlan;
  } finally {
    // Ensure the programmatic MCP browser session is closed
    await mcp.close();
  }
}

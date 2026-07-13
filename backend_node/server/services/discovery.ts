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
export async function runDiscovery(runId: string, url: string, authConfig: AuthConfig): Promise<any> {
  let initScript: string | undefined;
  
  if (authConfig.mode === 'jwt' && authConfig.credentials?.token) {
    initScript = buildJwtInitScript(authConfig.credentials.token);
  } else if (authConfig.mode === 'oidc' && authConfig.credentials) {
    try {
      const { performOidcLogin } = await import('../utils/auth.js');
      const token = await performOidcLogin(
        authConfig.oidc_issuer || '', 
        authConfig.oidc_client_id || '', 
        authConfig.oidc_client_secret || '', 
        authConfig.credentials
      );
      initScript = buildJwtInitScript(token);
    } catch (e) {
      console.warn('[Discovery] OIDC Login failed, will attempt discovery without token');
    }
  }

  const mcp = await createMcpSession(authConfig.storageStatePath, initScript);

  try {
    if (authConfig.mode === 'manual' && authConfig.credentials) {
      const hasExplicitLoginUrl = !!authConfig.login_url;
      const loginPage = authConfig.login_url || url;

      console.log(`[Discovery] Navigating to ${hasExplicitLoginUrl ? 'login page' : 'target URL'}: ${loginPage}`);
      await mcp.callTool({ name: 'browser_navigate', arguments: { url: loginPage } });

      try {
        await performManualLogin(mcp, authConfig.credentials);
      } catch (loginErr: any) {
        if (hasExplicitLoginUrl) {
          // login_url was explicitly provided — treat failure as a hard error
          throw loginErr;
        }
        // No explicit login_url — page may not require login, continue gracefully
        console.warn(`[Discovery] Login fields not found on "${loginPage}" — continuing without authentication. (${loginErr.message})`);
      }

      // Navigate to the actual target URL after login if different from login page
      if (loginPage !== url) {
        console.log(`[Discovery] Navigating to target URL after login: ${url}`);
        await mcp.callTool({ name: 'browser_navigate', arguments: { url } });
        await mcp.callTool({ name: 'browser_wait_for', arguments: { state: 'load' } });
      }
    } else {
      // Non-manual auth: navigate directly to the target URL
      await mcp.callTool({ name: 'browser_navigate', arguments: { url } });
    }

    // Capture snapshot, network requests, and console messages
    const rawSnapshot = await mcp.callTool({ name: 'browser_snapshot', arguments: {} });
    const rawNetwork = await mcp.callTool({ name: 'browser_network_requests', arguments: {} });

    // Parse accessibility tree and run ML risk prediction
    const elements = parseAccessibilityTree(rawSnapshot);
    const features = extractFeatures(elements);
    const riskScored = await predictRisk(features);

    // Classify elements into the Application Understanding Model
    const buttons: any[] = [];
    const forms: any[] = [];
    const links: any[] = [];
    const menus: any[] = [];
    const search: any[] = [];
    const auth: any[] = [];

    elements.forEach((el) => {
      const role = (el.role || '').toLowerCase();
      const tagName = (el.tagName || '').toLowerCase();
      const text = (el.name || el.text || '').toLowerCase();
      const id = (el.id || el.ref || '').toLowerCase();

      const elementData = {
        id: el.id || el.ref,
        tagName: el.tagName,
        role: el.role,
        text: el.name || el.text || '',
        bounds: el.bounds,
      };

      // Detect search
      if (
        id.includes('search') ||
        text.includes('search') ||
        role.includes('search')
      ) {
        search.push(elementData);
      }

      // Detect auth
      if (
        id.includes('login') || id.includes('sign-in') || id.includes('signin') ||
        id.includes('password') || id.includes('username') ||
        text.includes('log in') || text.includes('sign in') || text.includes('sign up') ||
        text.includes('logout') || text.includes('log out')
      ) {
        auth.push(elementData);
      }

      // Categorize general elements
      if (role === 'button' || tagName === 'button' || el.clickable === true) {
        buttons.push(elementData);
      } else if (
        role === 'textbox' || role === 'combobox' || role === 'checkbox' ||
        role === 'listbox' || tagName === 'input' || tagName === 'select' || tagName === 'textarea'
      ) {
        forms.push(elementData);
      } else if (role === 'link' || tagName === 'a') {
        links.push(elementData);
      } else if (role === 'menuitem' || role === 'menu') {
        menus.push(elementData);
      }
    });

    return {
      url,
      snapshot: rawSnapshot,
      networkRequests: rawNetwork,
      riskScored,
      elements,
      interactiveElements: {
        buttons: buttons.slice(0, 30), // Cap to keep database payload small
        forms: forms.slice(0, 30),
        links: links.slice(0, 30),
        menus: menus.slice(0, 30),
        search: search.slice(0, 15),
        auth: auth.slice(0, 15),
      },
    };
  } finally {
    // Ensure the programmatic MCP browser session is closed
    await mcp.close();
  }
}

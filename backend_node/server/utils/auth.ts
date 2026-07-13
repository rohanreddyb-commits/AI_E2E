import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { Credentials } from '../models/types.js';

/**
 * Traverses the accessibility tree recursively to find a node that matches the predicate.
 */
export function findNode(node: any, predicate: (n: any) => boolean): any | null {
  if (!node) return null;
  if (predicate(node)) {
    return node;
  }
  if (node.children && Array.isArray(node.children)) {
    for (const child of node.children) {
      const found = findNode(child, predicate);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Extracts the parsed accessibility tree from an MCP tool call result.
 */
export function getSnapshotTree(snapshotResult: any): any {
  if (snapshotResult?.content?.[0]?.type === 'text') {
    try {
      return JSON.parse(snapshotResult.content[0].text);
    } catch {
      // Return raw content if parsing fails
    }
  }
  return snapshotResult;
}

/**
 * Finds the username or password input ref in the accessibility tree snapshot.
 */
export function findFieldRef(snapshot: any, fieldType: 'username' | 'password'): string {
  const text = snapshot?.content?.[0]?.text || '';
  if (text.includes('### Snapshot') || text.includes('- textbox') || text.includes('- generic')) {
    const lines = text.split('\n');
    for (const line of lines) {
      if (fieldType === 'username') {
        const isInput = line.includes('textbox') || line.includes('searchbox') || line.includes('entry') || line.includes('text');
        const matchesName = line.toLowerCase().includes('username') || line.toLowerCase().includes('email') || line.toLowerCase().includes('login') || line.toLowerCase().includes('id');
        if (isInput && matchesName) {
          const match = line.match(/\[ref=(e\d+)\]/);
          if (match) return match[1];
        }
      } else {
        const isPassword = line.toLowerCase().includes('password') && (line.includes('textbox') || line.includes('password'));
        if (isPassword) {
          const match = line.match(/\[ref=(e\d+)\]/);
          if (match) return match[1];
        }
      }
    }
  }

  const tree = getSnapshotTree(snapshot);
  const node = findNode(tree, (n: any) => {
    const role = (n.role || '').toLowerCase();
    const name = (n.name || '').toLowerCase();

    if (fieldType === 'username') {
      const isInput = role === 'textbox' || role === 'searchbox' || role === 'entry' || role === 'text';
      const matchesName = name.includes('user') || name.includes('email') || name.includes('login') || name.includes('id');
      return isInput && matchesName;
    } else {
      return role === 'password' || (role === 'textbox' && name.includes('password'));
    }
  });

  if (!node || !node.ref) {
    throw new Error(`Could not find accessibility tree ref for field: ${fieldType}`);
  }
  return node.ref;
}

/**
 * Finds the submit button ref in the accessibility tree snapshot.
 */
export function findSubmitRef(snapshot: any): string {
  const text = snapshot?.content?.[0]?.text || '';
  if (text.includes('### Snapshot') || text.includes('- textbox') || text.includes('- generic')) {
    const lines = text.split('\n');
    for (const line of lines) {
      const isButton = line.includes('button');
      const matchesName = line.toLowerCase().includes('submit') || line.toLowerCase().includes('log in') || line.toLowerCase().includes('sign in') || line.toLowerCase().includes('enter') || line.toLowerCase().includes('login') || line.toLowerCase().includes('go');
      if (isButton && matchesName) {
        const match = line.match(/\[ref=(e\d+)\]/);
        if (match) return match[1];
      }
    }
  }

  const tree = getSnapshotTree(snapshot);
  const node = findNode(tree, (n: any) => {
    const role = (n.role || '').toLowerCase();
    const name = (n.name || '').toLowerCase();

    return (
      role === 'button' &&
      (name.includes('submit') ||
        name.includes('log in') ||
        name.includes('sign in') ||
        name.includes('enter') ||
        name.includes('login') ||
        name.includes('go'))
    );
  });

  if (!node || !node.ref) {
    throw new Error(`Could not find accessibility tree ref for submit button`);
  }
  return node.ref;
}

/**
 * Performs manual login steps via MCP tools using the provided credentials.
 */
export async function performManualLogin(mcp: Client, creds: Credentials): Promise<void> {
  // Wait initially for dynamic SPAs and loading animations to settle
  await new Promise((resolve) => setTimeout(resolve, 3000));

  let rawSnapshot: any;
  let usernameRef = '';
  let passwordRef = '';
  let lastError: any;

  // Retry finding the fields up to 5 times (waiting 1.5s between retries)
  for (let i = 0; i < 5; i++) {
    try {
      rawSnapshot = await mcp.callTool({ name: 'browser_snapshot', arguments: {} });
      usernameRef = findFieldRef(rawSnapshot, 'username');
      passwordRef = findFieldRef(rawSnapshot, 'password');
      break;
    } catch (err) {
      lastError = err;
      console.warn(`[Login Retry ${i + 1}/5] Could not locate login fields yet. Retrying in 1.5s...`);
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }

  if (!usernameRef || !passwordRef) {
    throw new Error(`Failed to locate login fields: ${lastError?.message || 'Unknown error'}`);
  }

  await mcp.callTool({ name: 'browser_type', arguments: { ref: usernameRef, text: creds.username ?? '' } });
  await mcp.callTool({ name: 'browser_type', arguments: { ref: passwordRef, text: creds.password ?? '' } });
  await mcp.callTool({ name: 'browser_click', arguments: { ref: findSubmitRef(rawSnapshot) } });
  await mcp.callTool({ name: 'browser_wait_for', arguments: { state: 'load' } });
}

/**
 * Generates the JavaScript code to inject a JWT token into localStorage.
 */
export function buildJwtInitScript(token: string): string {
  return `window.localStorage.setItem('token', '${token}');`;
}

/**
 * Perform OIDC login via Resource Owner Password Credentials grant to obtain a token
 */
export async function performOidcLogin(issuerUrl: string, clientId: string, clientSecret: string, creds: Credentials): Promise<string> {
  try {
    // Basic implementation of Resource Owner Password Credentials Grant using fetch
    // Real-world scenarios should use an OIDC discovery endpoint, but this suffices for the prototype
    const tokenUrl = issuerUrl.endsWith('/') ? `${issuerUrl}token` : `${issuerUrl}/token`;
    
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'password',
        client_id: clientId,
        client_secret: clientSecret,
        username: creds.username || '',
        password: creds.password || '',
        scope: 'openid profile email'
      }).toString()
    });
    
    const data = await response.json();
    
    if (!response.ok || !data.access_token) {
      throw new Error(data.error_description || data.error || 'OIDC provider did not return an access token');
    }
    
    return data.access_token;
  } catch (err: any) {
    console.error('OIDC Login failed:', err.message);
    throw new Error('OIDC Login failed: check issuer, client ID/secret, and credentials');
  }
}


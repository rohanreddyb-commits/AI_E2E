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
  const rawSnapshot = await mcp.callTool({ name: 'browser_snapshot', arguments: {} });
  const usernameRef = findFieldRef(rawSnapshot, 'username');
  const passwordRef = findFieldRef(rawSnapshot, 'password');

  await mcp.callTool({ name: 'browser_type', arguments: { ref: usernameRef, text: creds.username ?? '' } });
  await mcp.callTool({ name: 'browser_type', arguments: { ref: passwordRef, text: creds.password ?? '' } });
  await mcp.callTool({ name: 'browser_click', arguments: { ref: findSubmitRef(rawSnapshot) } });
  await mcp.callTool({ name: 'browser_wait_for', arguments: { state: 'networkidle' } });
}

/**
 * Generates the JavaScript code to inject a JWT token into localStorage.
 */
export function buildJwtInitScript(token: string): string {
  return `window.localStorage.setItem('token', '${token}');`;
}

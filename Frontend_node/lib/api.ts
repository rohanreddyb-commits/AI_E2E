import { RunConfig, TestScenario, BugReport, RunSummary } from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export interface DiscoverResponse {
  runId: string;
  status: 'discovering' | 'pending_requirements' | 'failed';
}

export interface DiscoverStatusResponse {
  status: string;
  discoveryModel: {
    interactiveElements: {
      buttons: any[];
      forms: any[];
      links: any[];
      menus: any[];
      search: any[];
      auth: any[];
    };
  } | null;
}

export interface PlanScenario {
  id: string;
  name: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  type: 'ui_ux' | 'content' | 'functional' | 'flow';
  happyPath: boolean;
  preconditions: string[];
  assertions: string[];
}

export interface PlanResponse {
  featureName: string;
  businessGoal: string;
  testObjective: string;
  preconditions: string[];
  scenarios: PlanScenario[];
}

export interface VisualFlowStep {
  id: string;
  flowId: string;
  block_type: string;
  description: string;
  target_selector: string | null;
  value: string | null;
  assertion: string | null;
  order_index: number;
}

export interface VisualFlow {
  id: string;
  runId: string;
  name: string;
  description: string;
  status: 'draft' | 'approved';
  playwright_code: string | null;
  steps: VisualFlowStep[];
}

export async function registerProject(name: string, url: string) {
  const response = await fetch(`${API_BASE_URL}/api/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, url })
  });
  if (!response.ok) throw new Error('Failed to register project');
  return await response.json();
}

export async function startDiscovery(url: string, auth: any): Promise<DiscoverResponse> {
  const response = await fetch(`${API_BASE_URL}/api/run/discover`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, auth }),
  });
  if (!response.ok) throw new Error('Failed to initiate discovery crawl');
  return await response.json();
}

export async function getDiscoverStatus(runId: string): Promise<DiscoverStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/run/${runId}/discover-status`);
  if (!response.ok) throw new Error('Failed to retrieve discovery status');
  return await response.json();
}

export async function generateQAPlan(runId: string, userPrompt: string): Promise<PlanResponse> {
  const response = await fetch(`${API_BASE_URL}/api/run/${runId}/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userPrompt }),
  });
  if (!response.ok) throw new Error('Failed to generate AI QA Plan');
  return await response.json();
}

export async function generateVisualFlows(runId: string, scenarioId?: string): Promise<VisualFlow[]> {
  const response = await fetch(`${API_BASE_URL}/api/run/${runId}/flows/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenarioId }),
  });
  if (!response.ok) throw new Error('Failed to generate visual flows');
  return await response.json();
}

export async function getVisualFlow(flowId: string): Promise<VisualFlow> {
  const response = await fetch(`${API_BASE_URL}/api/flows/${flowId}`);
  if (!response.ok) throw new Error('Failed to fetch visual flow');
  return await response.json();
}

export async function saveVisualFlow(flowId: string, name: string, description: string, steps: any[]): Promise<{ success: boolean }> {
  const response = await fetch(`${API_BASE_URL}/api/flows/${flowId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description, steps }),
  });
  if (!response.ok) throw new Error('Failed to update flow details');
  return await response.json();
}

export async function approveAndCompileFlow(flowId: string): Promise<{ success: boolean; playwrightCode: string }> {
  const response = await fetch(`${API_BASE_URL}/api/flows/${flowId}/approve`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error('Failed to approve and compile flow');
  return await response.json();
}

export async function startTestRunExecution(runId: string, slowMo: number): Promise<{ success: boolean }> {
  const response = await fetch(`${API_BASE_URL}/api/run/${runId}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slowMo }),
  });
  if (!response.ok) throw new Error('Failed to trigger execution run');
  return await response.json();
}

export async function controlTestRunExecution(runId: string, action: 'pause' | 'resume'): Promise<{ success: boolean; status: string }> {
  const response = await fetch(`${API_BASE_URL}/api/run/${runId}/execution/control`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });
  if (!response.ok) throw new Error('Failed to change execution state');
  return await response.json();
}

export async function getRun(runId: string) {
  const response = await fetch(`${API_BASE_URL}/api/run/${runId}`);
  if (!response.ok) throw new Error('Failed to fetch run details');
  return await response.json();
}

export async function stopRun(runId: string): Promise<{ success: boolean }> {
  const response = await fetch(`${API_BASE_URL}/api/run/${runId}/stop`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error('Failed to stop run');
  return await response.json();
}

export async function getReport(runId: string): Promise<GetRunReportResponse> {
  const [runRes, bugsRes] = await Promise.all([
    fetch(`${API_BASE_URL}/api/run/${runId}`),
    fetch(`${API_BASE_URL}/api/run/${runId}/bugs`)
  ]);

  if (!runRes.ok || !bugsRes.ok) throw new Error("Failed to fetch report resources");

  const run = await runRes.json();
  const bugs = await bugsRes.json();

  const reports: BugReport[] = bugs.map((b: any) => ({
    test_id: b.id,
    test_name: b.test_name,
    audit_type: b.test_name.includes('ui_ux') ? 'UI/UX Audit' : 'Content Audit',
    page_url: run.url,
    root_cause: b.root_cause,
    steps_to_reproduce: typeof b.steps === 'string' ? b.steps.split('\n') : (Array.isArray(b.steps) ? b.steps : [b.steps]),
    expected: 'Expected compliant page element behavior',
    actual: b.root_cause,
    selector: b.selector || '',
    screenshot_url: b.screenshot_path ? `${API_BASE_URL}/${b.screenshot_path}` : undefined,
    recommended_fix: b.fix,
    code_snippet: b.code_snippet || ''
  }));

  const summary: RunSummary = run.summary_json || {
    total_run: run.scenarios?.length || 0,
    passed_count: Math.max(0, (run.scenarios?.length || 0) - reports.length),
    warning_count: 0,
    failed_count: reports.length,
    top_issues: reports.slice(0, 5).map((r: any) => ({
      issue: r.root_cause,
      severity: 'high',
      estimated_fix_time: '5m'
    }))
  };

  return { runId, summary, reports };
}

export interface GetRunReportResponse {
  runId: string;
  summary: RunSummary;
  reports: BugReport[];
}

export async function chatInteraction(runId: string | null, message: string): Promise<{ response: string }> {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ runId, message }),
  });
  if (!response.ok) throw new Error(response.statusText);
  return await response.json();
}

export async function uploadAuthState(file: File): Promise<{ storageStatePath: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await fetch(`${API_BASE_URL}/api/upload/auth`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) throw new Error(response.statusText);
  return await response.json();
}

export async function chatWithFlowCopilot(flowId: string, message: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/flows/${flowId}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  if (!response.ok) throw new Error('Copilot interaction failed');
  return await response.json();
}

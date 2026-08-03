import { RunConfig, TestScenario, BugReport, RunSummary, PentestRunSnapshot, PentestFinding, PentestBackendOption, PentestProviderOption, PentestBackendKind, PentestProviderKind } from './types';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export interface DiscoverResponse {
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

export async function createProject(data: any) {
  const response = await fetch(`${API_BASE_URL}/api/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error('Failed to create project');
  return await response.json();
}

export async function getProject(projectId: string) {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}`);
  if (!response.ok) {
    if (response.status === 404) return null;
    const errText = await response.text().catch(() => '');
    throw new Error(`Failed to fetch project (${response.status}): ${errText || response.statusText}`);
  }
  return await response.json();
}

export async function startDiscovery(projectId: string, auth?: any): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/discover`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ auth })
  });
  if (!response.ok) throw new Error('Failed to initiate discovery crawl');
  return await response.json();
}

export async function getDiscoverStatus(projectId: string): Promise<DiscoverStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/discovery`);
  if (!response.ok) throw new Error('Failed to retrieve discovery status');
  const data = await response.json();
  return { status: 'completed', discoveryModel: data };
}

export async function uploadRequirements(projectId: string, raw_content: string) {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/requirements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw_content })
  });
  if (!response.ok) throw new Error('Failed to upload requirements');
  return await response.json();
}

export async function getRequirements(projectId: string) {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/requirements`);
  if (!response.ok) throw new Error('Failed to fetch requirements');
  return await response.json();
}

export async function analyzeRequirements(projectId: string) {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/requirements/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  if (!response.ok) throw new Error('Failed to start analysis');
  return await response.json();
}

export async function getAnalysis(projectId: string) {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/requirements/analysis`);
  if (!response.ok) throw new Error('Failed to fetch analysis');
  return await response.json();
}

export async function generateQAPlan(projectId: string, userPrompt: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/test-plans/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userPrompt }),
  });
  if (!response.ok) throw new Error('Failed to generate AI QA Plan');
  return await response.json();
}

export async function getTestPlans(projectId: string): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/test-plans`);
  if (!response.ok) throw new Error('Failed to fetch test plans');
  return await response.json();
}

export async function generateVisualFlows(testCaseId: string): Promise<VisualFlow> {
  const response = await fetch(`${API_BASE_URL}/api/test-cases/${testCaseId}/workflow/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  if (!response.ok) throw new Error('Failed to generate visual flows');
  return await response.json();
}

export async function getVisualFlow(flowId: string): Promise<VisualFlow> {
  const response = await fetch(`${API_BASE_URL}/api/workflows/${flowId}`);
  if (!response.ok) throw new Error('Failed to fetch visual flow');
  return await response.json();
}

export async function getWorkflowByTestCase(testCaseId: string): Promise<VisualFlow> {
  const response = await fetch(`${API_BASE_URL}/api/test-cases/${testCaseId}/workflow`);
  if (response.status === 404) throw new Error('404 Workflow not found');
  if (!response.ok) throw new Error('Failed to fetch workflow');
  return await response.json();
}

export async function getTestCase(testCaseId: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/test-cases/${testCaseId}`);
  if (!response.ok) throw new Error('Failed to fetch test case');
  return await response.json();
}

export async function saveVisualFlow(flowId: string, steps: any[]): Promise<{ success: boolean }> {
  const response = await fetch(`${API_BASE_URL}/api/workflows/${flowId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ blocks: steps }),
  });
  if (!response.ok) throw new Error('Failed to update flow details');
  return await response.json();
}

export async function approveAndCompileFlow(flowId: string): Promise<{ success: boolean; playwrightCode: string }> {
  const response = await fetch(`${API_BASE_URL}/api/workflows/${flowId}/approve`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error('Failed to approve and compile flow');
  return await response.json();
}

export async function startTestRunExecution(projectId: string): Promise<{ success: boolean }> {
  const runRes = await fetch(`${API_BASE_URL}/api/projects/${projectId}/runs`, { method: 'POST' });
  const runData = await runRes.json();
  
  const response = await fetch(`${API_BASE_URL}/api/runs/${runData.id}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  if (!response.ok) throw new Error('Failed to trigger execution run');
  return await response.json();
}

export async function controlTestRunExecution(runId: string, action: 'pause' | 'resume'): Promise<{ success: boolean; status: string }> {
  const response = await fetch(`${API_BASE_URL}/api/runs/${runId}/${action}`, {
    method: 'POST'
  });
  if (!response.ok) throw new Error('Failed to change execution state');
  return await response.json();
}

export async function getRun(runId: string) {
  const response = await fetch(`${API_BASE_URL}/api/runs/${runId}`);
  if (!response.ok) throw new Error('Failed to fetch run details');
  return await response.json();
}

export async function stopRun(runId: string): Promise<{ success: boolean }> {
  // We need to implement stop in the runs controller if needed
  throw new Error('Not implemented');
}

export interface GetRunReportResponse {
  runId: string;
  summary: RunSummary;
  reports: BugReport[];
}

export async function chatInteraction(projectId: string | null, message: string): Promise<{ response: string }> {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, message }),
  });
  if (!response.ok) throw new Error(response.statusText);
  return await response.json();
}

export async function chatWithFlowCopilot(flowId: string, message: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/workflows/${flowId}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  if (!response.ok) throw new Error('Copilot interaction failed');
  return await response.json();
}
export async function getRuns(projectId: string): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/runs`);
  if (!response.ok) throw new Error('Failed to fetch runs');
  return await response.json();
}

export async function startRun(projectId: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  if (!response.ok) throw new Error('Failed to start run');
  return await response.json();
}

// --- Requirement document ingestion (PDF/DOCX) ---

export async function uploadRequirementDocument(projectId: string, file: File): Promise<{ id: string; status: string; extracted_chars: number }> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/requirements/upload`, {
    method: 'POST',
    body: formData
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to upload document');
  }
  return await response.json();
}

export async function getDocumentUploads(projectId: string): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/documents`);
  if (!response.ok) throw new Error('Failed to fetch document uploads');
  return await response.json();
}

// --- Requirement Traceability Matrix (RTM) ---

export interface RtmResult {
  project_id: string;
  total_requirements: number;
  covered_requirements: number;
  partially_covered_requirements: number;
  uncovered_requirements: number;
  failed_requirements: number;
  total_test_cases: number;
  traceable_test_cases: number;
  requirement_coverage_pct: number;
  test_coverage_pct: number;
  execution_coverage_pct: number;
  requirements: Array<{
    id: string; req_key: string; req_type: string; title: string; module: string | null;
    priority: string | null; linked_test_case_count: number; executed_test_case_count: number;
    passed_test_case_count: number; failed_test_case_count: number;
    coverage_status: 'covered' | 'partially_covered' | 'uncovered' | 'failed';
  }>;
}

export async function getRtm(projectId: string): Promise<RtmResult> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/rtm`);
  if (!response.ok) throw new Error('Failed to fetch RTM');
  return await response.json();
}

export async function snapshotRtm(projectId: string): Promise<RtmResult & { id: string }> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/rtm/snapshot`, { method: 'POST' });
  if (!response.ok) throw new Error('Failed to snapshot RTM');
  return await response.json();
}

export async function getRtmHistory(projectId: string): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/rtm/history`);
  if (!response.ok) throw new Error('Failed to fetch RTM history');
  return await response.json();
}

export async function getStaleWorkflows(projectId: string): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/governance/stale-workflows`);
  if (!response.ok) throw new Error('Failed to fetch stale workflows');
  return await response.json();
}

export async function regenerateWorkflow(workflowId: string): Promise<{ success: boolean; code: string }> {
  const response = await fetch(`${API_BASE_URL}/api/workflows/${workflowId}/regenerate`, { method: 'POST' });
  if (!response.ok) throw new Error('Failed to regenerate workflow');
  return await response.json();
}

// --- Artifacts ---

export async function getRunArtifacts(runId: string, filters?: { type?: string; phase?: string }): Promise<any[]> {
  const params = new URLSearchParams(filters as Record<string, string>).toString();
  const response = await fetch(`${API_BASE_URL}/api/runs/${runId}/artifacts${params ? `?${params}` : ''}`);
  if (!response.ok) throw new Error('Failed to fetch artifacts');
  return await response.json();
}

export async function getReports(projectId: string): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/reports`);
  if (!response.ok) throw new Error('Failed to fetch reports');
  return await response.json();
}
export async function resyncProject(projectId: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/resync`, {
    method: 'POST'
  });
  if (!response.ok) throw new Error('Failed to resync project');
  return await response.json();
}

export async function generateIncrementalTestPlan(projectId: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/test-plans/incremental`, {
    method: 'POST'
  });
  if (!response.ok) throw new Error('Failed to generate incremental plan');
  return await response.json();
}

export async function deleteProject(projectId: string): Promise<{ success: boolean }> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, {
    method: 'DELETE'
  });
  if (!response.ok) throw new Error('Failed to delete project');
  return await response.json();
}

export async function uploadAuthState(file: File): Promise<{ storageStatePath: string }> {
  // Fallback stub for auth state upload
  return { storageStatePath: 'mock_auth_state.json' };
}

// --- Agentic Pentest Module ---

export interface LaunchPentestRunRequest {
  goal: string;
  targets: string[];
  backend: PentestBackendKind;
  provider: PentestProviderKind;
  model?: string;
  maxDecisions?: number;
  maxAttemptsPerTask?: number;
  authorizationAcknowledged: true;
  localAcknowledgeRisk?: boolean;
}

export async function launchPentestRun(
  projectId: string,
  data: LaunchPentestRunRequest
): Promise<{ runId: string; status: string; revision: number }> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/pentest-runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to launch pentest run');
  }
  return await response.json();
}

export async function getPentestRunsForProject(projectId: string): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/pentest-runs`);
  if (!response.ok) throw new Error('Failed to fetch pentest runs');
  return await response.json();
}

export async function getPentestRun(runId: string): Promise<PentestRunSnapshot> {
  const response = await fetch(`${API_BASE_URL}/api/pentest-runs/${runId}`);
  if (!response.ok) throw new Error('Failed to fetch pentest run');
  return await response.json();
}

export async function stopPentestRun(runId: string): Promise<{ stopped: boolean }> {
  const response = await fetch(`${API_BASE_URL}/api/pentest-runs/${runId}/stop`, { method: 'POST' });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to stop pentest run');
  }
  return await response.json();
}

export async function resumePentestRun(runId: string): Promise<{ runId: string; status: string }> {
  const response = await fetch(`${API_BASE_URL}/api/pentest-runs/${runId}/resume`, { method: 'POST' });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to resume pentest run');
  }
  return await response.json();
}

export async function getPentestFindings(runId: string): Promise<PentestFinding[]> {
  const response = await fetch(`${API_BASE_URL}/api/pentest-runs/${runId}/findings`);
  if (!response.ok) throw new Error('Failed to fetch findings');
  return await response.json();
}

export async function generatePentestFindings(runId: string): Promise<PentestFinding[]> {
  const response = await fetch(`${API_BASE_URL}/api/pentest-runs/${runId}/findings/generate`, { method: 'POST' });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to generate findings');
  }
  return await response.json();
}

export async function getPentestBackends(): Promise<PentestBackendOption[]> {
  const response = await fetch(`${API_BASE_URL}/api/pentest/backends`);
  if (!response.ok) throw new Error('Failed to fetch pentest backends');
  return await response.json();
}

export async function getPentestProviders(): Promise<PentestProviderOption[]> {
  const response = await fetch(`${API_BASE_URL}/api/pentest/providers`);
  if (!response.ok) throw new Error('Failed to fetch pentest providers');
  return await response.json();
}

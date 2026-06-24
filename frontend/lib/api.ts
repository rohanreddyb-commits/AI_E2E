import { RunConfig, TestScenario, BugReport, RunSummary } from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export interface StartRunResponse {
  runId: string;
  scenarios: TestScenario[];
  status: string;
}

export interface GetRunStatusResponse {
  runId: string;
  status: string;
  results: any[];
  scenarios: TestScenario[];
}

export interface GetRunReportResponse {
  runId: string;
  summary: RunSummary;
  reports: BugReport[];
}

export async function startRun(config: RunConfig): Promise<StartRunResponse> {
  const response = await fetch(`${API_BASE_URL}/api/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(config),
  });
  if (!response.ok) {
    throw new Error(`Failed to start run: ${response.statusText}`);
  }
  return response.json();
}

export async function getRun(runId: string): Promise<GetRunStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/run/${runId}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch run: ${response.statusText}`);
  }
  return response.json();
}

export async function stopRun(runId: string): Promise<{ status: string }> {
  const response = await fetch(`${API_BASE_URL}/api/run/${runId}/stop`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(`Failed to stop run: ${response.statusText}`);
  }
  return response.json();
}

export async function getReport(runId: string): Promise<GetRunReportResponse> {
  const response = await fetch(`${API_BASE_URL}/api/run/${runId}/report`);
  if (!response.ok) {
    throw new Error(`Failed to fetch report: ${response.statusText}`);
  }
  return response.json();
}

export async function chatInteraction(runId: string | null, message: string): Promise<{ response: string }> {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ runId, message }),
  });
  if (!response.ok) {
    throw new Error(`Chat interaction failed: ${response.statusText}`);
  }
  return response.json();
}

export async function uploadAuthState(file: File): Promise<{ storageStatePath: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/api/upload/auth`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) {
    throw new Error(`Auth upload failed: ${response.statusText}`);
  }
  return response.json();
}

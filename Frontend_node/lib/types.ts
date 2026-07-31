export interface Credentials {
  username: string;
  password: string;
}

export interface AuthConfig {
  mode: 'manual' | 'jwt' | 'sso';
  login_url?: string;
  credentials?: Credentials;
  jwt?: string;
  storageStatePath?: string;
}

export interface RunConfig {
  url: string;
  auth: AuthConfig;
  scope: 'full' | 'targeted' | 'ui_ux' | 'content' | 'flow';
  targetFeature?: string;
  slowMo: number;
}

export type RunStatus = 'idle' | 'running' | 'completed' | 'failed' | 'stopped';

export interface TestScenario {
  id: string;
  type: 'ui_ux' | 'content' | 'functional' | 'flow';
  name: string;
  description: string;
  steps: string[];
  priority: 'high' | 'medium' | 'low';
}

export interface AuditFinding {
  id: string;
  status: 'pass' | 'warn' | 'fail';
  message: string;
  selector: string;
  details?: Record<string, any>;
}

export interface LogEvent {
  type: 'log' | 'status' | 'complete' | 'error';
  testId: string;
  testName: string;
  step?: string;
  status?: 'running' | 'pass' | 'warn' | 'fail' | 'idle';
  timestamp: string;
  screenshot?: string; // Base64 PNG
  duration?: number;
  audit_findings?: AuditFinding[];
}

export interface BugReport {
  test_id: string;
  test_name: string;
  audit_type: string;
  page_url: string;
  root_cause: string;
  steps_to_reproduce: string[];
  expected: string;
  actual: string;
  selector: string;
  screenshot_url?: string;
  recommended_fix: string;
  code_snippet?: string;
}

export interface IssueSummaryItem {
  issue: string;
  severity: string;
  estimated_fix_time: string;
}

export interface RunSummary {
  total_run: number;
  passed_count: number;
  warning_count: number;
  failed_count: number;
  top_issues: IssueSummaryItem[];
}

// --- Agentic Pentest Module ---

export type PentestTaskKind = 'discover' | 'enumerate' | 'test' | 'exploit' | 'verify' | 'recover';
export type PentestTaskStatus = 'blocked' | 'ready' | 'active' | 'done' | 'failed';
export type PentestRunStatus = 'running' | 'completed' | 'paused' | 'failed';
export type PentestBackendKind = 'docker' | 'ssh' | 'local';
export type PentestProviderKind = 'ollama' | 'claude' | 'codex';
export type PentestSeverity = 'info' | 'low' | 'medium' | 'high' | 'critical';

export interface PentestTask {
  runId: string;
  taskId: string;
  kind: PentestTaskKind;
  target: string;
  objective: string;
  doneWhen: string;
  basisIds: string[];
  dependsOn: string[];
  status: PentestTaskStatus;
  createdRevision: number;
}

export interface PentestObservation {
  observationId: string;
  runId: string;
  taskId: string;
  attemptId: string;
  statement: string;
  traceEpisodeId: string;
  evidenceSequences: number[];
  createdRevision: number;
}

export interface PentestAttempt {
  attemptId: string;
  runId: string;
  taskId: string;
  status: 'active' | 'done' | 'progress' | 'blocked' | 'failed' | 'error';
  startedRevision: number;
  finishedRevision: number | null;
  traceEpisodeId: string | null;
  summary: string | null;
  failureKind: string | null;
  failureMessage: string | null;
}

export interface PentestTransition {
  runId: string;
  revision: number;
  kind: string;
  taskId: string | null;
  attemptId: string | null;
  detail: Record<string, any>;
  createdAt: number;
}

export interface PentestRunSnapshot {
  runId: string;
  projectId: string;
  goal: string;
  allowedTargets: string[];
  status: PentestRunStatus;
  revision: number;
  maxAttemptsPerTask: number;
  backend: PentestBackendKind;
  provider: PentestProviderKind;
  model: string | null;
  maxDecisions: number;
  createdAt: number;
  tasks: PentestTask[];
  observations: PentestObservation[];
  attempts: PentestAttempt[];
  transitions: PentestTransition[];
}

export interface PentestFinding {
  finding_id: string;
  run_id: string;
  severity: PentestSeverity;
  title: string;
  description: string;
  evidence_observation_ids: string; // JSON-encoded string array, as stored
  recommendation: string | null;
  created_at: number;
}

export interface PentestBackendOption {
  id: PentestBackendKind;
  label: string;
  healthy: boolean;
  default?: boolean;
}

export interface PentestProviderOption {
  id: PentestProviderKind;
  label: string;
  configured: boolean;
  default?: boolean;
}

// PENTEST_* WebSocket telemetry events (Pentest TRD §9)
export type PentestWsEvent =
  | { type: 'PENTEST_TASK_SELECTED'; runId: string; taskId: string; kind: PentestTaskKind; target: string; objective: string }
  | { type: 'PENTEST_COMMAND'; runId: string; taskId: string; command: string; backend: string }
  | { type: 'PENTEST_LOG'; runId: string; level: 'info' | 'warn' | 'error'; message: string }
  | { type: 'PENTEST_OBSERVATION'; runId: string; taskId: string; evidence: string; kind: PentestTaskKind }
  | { type: 'PENTEST_FINISH'; runId: string; status: string; basisIds: string[] }
  | { type: 'PENTEST_FAILED'; runId: string; reason: string };

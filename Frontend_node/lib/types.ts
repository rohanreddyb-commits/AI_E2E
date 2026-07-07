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

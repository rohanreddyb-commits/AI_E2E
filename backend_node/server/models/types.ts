export interface Credentials {
  username?: string;
  password?: string;
  token?: string;
}

export interface AuthConfig {
  mode: 'manual' | 'jwt' | 'sso' | 'oidc' | 'none';
  storageStatePath?: string;
  credentials?: Credentials;
  login_url?: string;
  scope?: string[];
  additionalPrompt?: string;
  oidc_issuer?: string;
  oidc_client_id?: string;
  oidc_client_secret?: string;
}

export interface ScenarioStep {
  action: string;
  target: string;
  value: string | null;
  assertion: string | null;
  description?: string;
}

export interface TestScenario {
  id: string;
  type: 'ui_ux' | 'content' | 'functional' | 'flow';
  name: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  steps: ScenarioStep[];
}

export interface TestPlan {
  scenarios: TestScenario[];
}

export interface ElementFeatures {
  id: string;
  tagName: string;
  role: string;
  text: string;
  features: number[]; // Must have length 10
}

export interface RiskPrediction {
  id: string;
  tagName: string;
  role: string;
  text: string;
  riskScore: number;
  priority: 'high' | 'medium' | 'low';
}

export interface BugReport {
  id: string;
  runId: string;
  testName: string;
  rootCause: string;
  steps: string;
  fix: string;
  screenshotPath: string | null;
}

export interface RunHistory {
  id: string;
  url: string;
  scope: string;
  status: 'running' | 'completed' | 'failed' | 'stopped';
  createdAt: string;
  completedAt: string | null;
  summaryJson: string | null;
}

export interface DiscoveryData {
  url: string;
  snapshot: any;
  networkRequests: any;
  riskScored: RiskPrediction[];
  scope?: string[];
  userPrompt?: string;
}

export interface Project {
  id: string;
  name: string;
  url: string;
  createdAt: string;
}

export interface TestPlan {
  id: string;
  runId: string;
  featureName: string;
  businessGoal: string;
  testObjective: string;
  preconditions: string[]; // De-serialized in service layer
  scenarios: TestScenario[];
  createdAt: string;
}

export interface FlowStep {
  id: string;
  flowId: string;
  block_type: 'navigate' | 'click' | 'type' | 'verify' | 'login' | 'screenshot' | 'upload_file' | 'download_file' | 'javascript' | 'wait' | 'api_call' | 'loop' | 'condition' | 'variable' | 'extract_text' | 'store_value' | 'compare' | 'custom_ai';
  description: string;
  target_selector: string | null;
  value: string | null;
  assertion: string | null;
  order_index: number;
  metadata_json?: string | null;
}

export interface TestFlow {
  id: string;
  runId: string;
  name: string;
  description: string;
  status: 'draft' | 'approved';
  playwright_code?: string | null;
  steps?: FlowStep[];
  createdAt: string;
}

export interface Execution {
  id: string;
  runId: string;
  flowId: string;
  status: 'pending' | 'running' | 'paused' | 'completed' | 'failed' | 'stopped';
  startedAt: string | null;
  finishedAt: string | null;
  durationMs: number | null;
  logOutputPath: string | null;
  videoArtifactPath: string | null;
  traceArtifactPath: string | null;
}


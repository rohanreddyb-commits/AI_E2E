export interface Credentials {
  username?: string;
  password?: string;
  token?: string;
}

export interface AuthConfig {
  mode: 'manual' | 'jwt' | 'sso';
  storageStatePath?: string;
  credentials?: Credentials;
  scope?: string[];
  additionalPrompt?: string;
}

export interface ScenarioStep {
  action: string;
  target: string;
  value: string | null;
  assertion: string | null;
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

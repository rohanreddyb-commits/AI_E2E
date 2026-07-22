export type ActionType = 'CLICK' | 'INPUT' | 'HOVER' | 'SELECT' | 'VERIFY' | 'NAVIGATE' | 'UNKNOWN';

export class HealingTimeoutException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HealingTimeoutException';
  }
}

export class StateDerailmentException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StateDerailmentException';
  }
}

export interface BusinessIntent {
  action: ActionType;
  targetType: string; // e.g., "SEARCH_BOX", "LOGIN_BUTTON", "CART_LINK"
  context: string; // Surrounding business context, e.g., "Authentication", "E-commerce checkout"
  expectedOutcome?: string; // What the user expects to happen after the action
  originalText?: string; // Any text value associated (e.g., text to type)
}

export interface ElementSnapshot {
  tag: string;
  role: string | null;
  ariaLabel: string | null;
  text: string;
  innerText?: string;
  placeholder: string | null;
  name: string | null;
  value: string | null;
  type: string | null;
  className: string;
  id: string;
  testId: string | null;
  boundingBox: { x: number; y: number; width: number; height: number } | null;
  isVisible: boolean;
  isEnabled: boolean;
  isClickable: boolean;
  tabIndex: number;
  xpath: string;
  cssPath: string;
  domDepth: number;
  parentContainer?: { tag: string; role: string | null } | null;
}

export interface SemanticSnapshot {
  url: string;
  title: string;
  viewport: { width: number; height: number };
  elements: ElementSnapshot[];
}

export interface ExecutionMetadata {
  projectId: string;
  runId: string;
  testCaseId: string;
  stepId: string;
  previousSteps: string[];
  businessStory: string;
  // NEW: semantic intent for the step
  semanticIntent?: string;
}

export interface ScratchpadEntry {
  stage: string;
  timestamp: string;
  note: string;
  details?: Record<string, any>;
}

export interface ScratchpadState {
  goal: string;
  failedSelector: string;
  notes: ScratchpadEntry[];
}

export interface HealingContext {
  metadata: ExecutionMetadata;
  failedSelector: string;
  errorMessage: string;
  snapshot: SemanticSnapshot;
  intent?: BusinessIntent;
  fingerprint?: import('./fingerprint-engine').PageFingerprint;
  workflowIntent?: import('./workflow-context').WorkflowIntent;
  scratchpad?: ScratchpadState;
}

export interface RankingScores {
  semanticSimilarity: number;
  accessibilityMatch: number;
  roleMatch: number;
  textSimilarity: number;
  visualSimilarity: number;
  clickableScore: number;
  historicalSuccess: number;
  llmReasoningScore: number;
  totalScore: number;
}

export interface HealingCandidate {
  element: ElementSnapshot;
  scores: RankingScores;
  reasoning: string;
  confidence: number;
  risk: string;
  expectedOutcome: string;
}

export interface GeminiCandidate {
  suggestedSelector: string;
  selectorType: 'xpath' | 'css' | 'testId' | 'role' | 'text';
  confidence: number;
  reasoning: string;
}

export interface HealingResult {
  success: boolean;
  selectedCandidate?: HealingCandidate;
  verifiedMethod?: string;
  executionTimeMs: number;
  error?: string;
  healedSelector?: string;
  healedXPath?: string;
  confidence?: number;
  verificationMethod?: string;
  scratchpad?: ScratchpadState;
}


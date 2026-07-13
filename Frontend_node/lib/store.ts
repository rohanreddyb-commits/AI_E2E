import { create } from 'zustand';
import { LogEvent, TestScenario } from './types';
import { VisualFlow, PlanResponse, DiscoverStatusResponse } from './api';

interface ProjectState {
  projectId: string | null;
  projectUrl: string | null;
  projectName: string | null;

  // Run execution context
  runId: string | null;
  status: string;
  scenarios: any[];

  // Requirements & Analysis
  discoveryModel: DiscoverStatusResponse['discoveryModel'] | null;
  analysisResults: any | null; // modules, actors, rules etc.
  
  // Planning
  qaPlan: PlanResponse | null;
  testCases: any[]; // New structure for TCs
  
  // Execution
  flows: VisualFlow[];
  currentFlow: VisualFlow | null;
  logs: LogEvent[];
  testStatuses: Record<string, 'pass' | 'warn' | 'fail' | 'running' | 'idle'>;
  stepStatuses: Record<string, 'pass' | 'fail' | 'running' | 'idle'>;
  screencastFrame: string | null;

  setProjectId: (projectId: string | null) => void;
  setProjectUrl: (url: string | null) => void;
  setProjectName: (name: string | null) => void;

  setRunId: (runId: string | null) => void;
  setRunUrl: (url: string | null) => void;
  setStatus: (status: string) => void;
  setScenarios: (scenarios: any[]) => void;

  setDiscoveryModel: (model: DiscoverStatusResponse['discoveryModel']) => void;
  setAnalysisResults: (results: any) => void;
  setQaPlan: (plan: PlanResponse) => void;
  setTestCases: (cases: any[]) => void;
  
  setFlows: (flows: VisualFlow[]) => void;
  setCurrentFlow: (flow: VisualFlow | null) => void;
  
  addLog: (log: LogEvent) => void;
  clearLogs: () => void;
  updateTestStatus: (testId: string, status: 'pass' | 'warn' | 'fail' | 'running' | 'idle') => void;
  updateStepStatus: (stepId: string, status: 'pass' | 'fail' | 'running' | 'idle') => void;
  setScreencastFrame: (frame: string | null) => void;

  resetStore: () => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  projectId: null,
  projectUrl: null,
  projectName: null,

  runId: null,
  status: 'idle',
  scenarios: [],

  discoveryModel: null,
  analysisResults: null,
  
  qaPlan: null,
  testCases: [],
  
  flows: [],
  currentFlow: null,
  logs: [],
  testStatuses: {},
  stepStatuses: {},
  screencastFrame: null,

  setProjectId: (projectId) => set({ projectId }),
  setProjectUrl: (projectUrl) => set({ projectUrl }),
  setProjectName: (projectName) => set({ projectName }),

  setRunId: (runId) => set({ runId }),
  setRunUrl: (url) => set({ projectUrl: url }),
  setStatus: (status) => set({ status }),
  setScenarios: (scenarios) => set({ scenarios }),

  setDiscoveryModel: (discoveryModel) => set({ discoveryModel }),
  setAnalysisResults: (analysisResults) => set({ analysisResults }),
  setQaPlan: (qaPlan) => set({ qaPlan }),
  setTestCases: (testCases) => set({ testCases }),

  setFlows: (flows) => set({ flows }),
  setCurrentFlow: (currentFlow) => set({ currentFlow }),

  setScreencastFrame: (screencastFrame) => set({ screencastFrame }),
  addLog: (log) => set((state) => {
    const nextLogs = [...state.logs, log];
    const nextStatuses = { ...state.testStatuses };
    
    if (log.testId && log.testId !== 'global' && log.testId !== 'setup') {
      if (log.status) {
        nextStatuses[log.testId] = log.status;
      }
    }
    
    return { 
      logs: nextLogs,
      testStatuses: nextStatuses
    };
  }),
  clearLogs: () => set({ logs: [] }),
  updateTestStatus: (testId, status) => set((state) => ({
    testStatuses: {
      ...state.testStatuses,
      [testId]: status
    }
  })),
  updateStepStatus: (stepId, status) => set((state) => ({
    stepStatuses: {
      ...state.stepStatuses,
      [stepId]: status
    }
  })),

  resetStore: () => set({
    projectId: null,
    projectUrl: null,
    projectName: null,
    runId: null,
    status: 'idle',
    scenarios: [],
    discoveryModel: null,
    analysisResults: null,
    qaPlan: null,
    testCases: [],
    flows: [],
    currentFlow: null,
    logs: [],
    testStatuses: {},
    stepStatuses: {},
    screencastFrame: null,
  })
}));

export const useRunStore = useProjectStore;

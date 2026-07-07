import { create } from 'zustand';
import { TestScenario, LogEvent, RunStatus } from './types';
import { VisualFlow, PlanResponse, DiscoverStatusResponse } from './api';

interface RunState {
  runId: string | null;
  runUrl: string | null;
  status: RunStatus;
  scenarios: TestScenario[];
  logs: LogEvent[];
  testStatuses: Record<string, 'pass' | 'warn' | 'fail' | 'running' | 'idle'>;
  
  // New visual planning state variables
  discoveryModel: DiscoverStatusResponse['discoveryModel'] | null;
  qaPlan: PlanResponse | null;
  flows: VisualFlow[];
  currentFlow: VisualFlow | null;
  stepStatuses: Record<string, 'pass' | 'fail' | 'running' | 'idle'>;
  screencastFrame: string | null;

  setRunId: (runId: string | null) => void;
  setRunUrl: (url: string | null) => void;
  setStatus: (status: RunStatus) => void;
  setScenarios: (scenarios: TestScenario[]) => void;
  addLog: (log: LogEvent) => void;
  clearLogs: () => void;
  updateTestStatus: (testId: string, status: 'pass' | 'warn' | 'fail' | 'running' | 'idle') => void;
  updateStepStatus: (stepId: string, status: 'pass' | 'fail' | 'running' | 'idle') => void;
  setScreencastFrame: (frame: string | null) => void;
  
  setDiscoveryModel: (model: DiscoverStatusResponse['discoveryModel']) => void;
  setQaPlan: (plan: PlanResponse) => void;
  setFlows: (flows: VisualFlow[]) => void;
  setCurrentFlow: (flow: VisualFlow | null) => void;
  resetStore: () => void;
}

export const useRunStore = create<RunState>((set) => ({
  runId: null,
  runUrl: null,
  status: 'idle',
  scenarios: [],
  logs: [],
  testStatuses: {},
  
  discoveryModel: null,
  qaPlan: null,
  flows: [],
  currentFlow: null,
  stepStatuses: {},
  screencastFrame: null,

  setRunId: (runId) => set({ runId }),
  setRunUrl: (runUrl) => set({ runUrl }),
  setStatus: (status) => set({ status }),
  setScreencastFrame: (screencastFrame) => set({ screencastFrame }),
  setScenarios: (scenarios) => {
    const initialStatuses: Record<string, 'pass' | 'warn' | 'fail' | 'running' | 'idle'> = {};
    scenarios.forEach((s) => {
      initialStatuses[s.id] = 'idle';
    });
    set({ scenarios, testStatuses: initialStatuses });
  },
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

  setDiscoveryModel: (discoveryModel) => set({ discoveryModel }),
  setQaPlan: (qaPlan) => set({ qaPlan }),
  setFlows: (flows) => set({ flows }),
  setCurrentFlow: (currentFlow) => set({ currentFlow }),

  resetStore: () => set({
    runId: null,
    runUrl: null,
    status: 'idle',
    scenarios: [],
    logs: [],
    testStatuses: {},
    discoveryModel: null,
    qaPlan: null,
    flows: [],
    currentFlow: null,
    stepStatuses: {},
    screencastFrame: null,
  })
}));

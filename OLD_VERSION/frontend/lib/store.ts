import { create } from 'zustand';
import { TestScenario, LogEvent, RunStatus } from './types';

interface RunState {
  runId: string | null;
  status: RunStatus;
  scenarios: TestScenario[];
  logs: LogEvent[];
  testStatuses: Record<string, 'pass' | 'warn' | 'fail' | 'running' | 'idle'>;
  
  setRunId: (runId: string | null) => void;
  setStatus: (status: RunStatus) => void;
  setScenarios: (scenarios: TestScenario[]) => void;
  addLog: (log: LogEvent) => void;
  clearLogs: () => void;
  updateTestStatus: (testId: string, status: 'pass' | 'warn' | 'fail' | 'running' | 'idle') => void;
  resetStore: () => void;
}

export const useRunStore = create<RunState>((set) => ({
  runId: null,
  status: 'idle',
  scenarios: [],
  logs: [],
  testStatuses: {},

  setRunId: (runId) => set({ runId }),
  setStatus: (status) => set({ status }),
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
    
    // Update individual test status reactively if log event provides it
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
  resetStore: () => set({
    runId: null,
    status: 'idle',
    scenarios: [],
    logs: [],
    testStatuses: {}
  })
}));

import { useRunStore } from '../../lib/store';
import { TestGroup } from './TestGroup';

export function TestTree() {
  const { scenarios, testStatuses, logs } = useRunStore();

  if (scenarios.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 border border-dashed border-border-default rounded-lg text-center h-48 bg-surface-panel/30">
        <p className="text-sm text-text-secondary">
          No active scenarios inferred yet.
        </p>
        <p className="text-xs text-text-tertiary mt-1">
          Provide an application URL and trigger a run config to generate test trees.
        </p>
      </div>
    );
  }

  // Split scenarios by categories
  const uiUxScenarios = scenarios.filter((s) => s.type === 'ui_ux');
  const contentScenarios = scenarios.filter((s) => s.type === 'content');
  const functionalScenarios = scenarios.filter((s) => s.type === 'functional');
  const flowScenarios = scenarios.filter((s) => s.type === 'flow');

  return (
    <div className="space-y-4">
      <TestGroup
        type="ui_ux"
        scenarios={uiUxScenarios}
        testStatuses={testStatuses}
        logs={logs}
      />
      <TestGroup
        type="content"
        scenarios={contentScenarios}
        testStatuses={testStatuses}
        logs={logs}
      />
      <TestGroup
        type="functional"
        scenarios={functionalScenarios}
        testStatuses={testStatuses}
        logs={logs}
      />
      <TestGroup
        type="flow"
        scenarios={flowScenarios}
        testStatuses={testStatuses}
        logs={logs}
      />
    </div>
  );
}
export default TestTree;

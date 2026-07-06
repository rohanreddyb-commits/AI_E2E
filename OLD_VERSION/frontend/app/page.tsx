"use client";

import { ControlPanel } from '../components/ControlPanel/ControlPanel';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-surface-base text-text-primary">
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-2xl bg-surface-panel border border-border-default rounded-lg p-6 md:p-8 shadow-lg">
          <div className="mb-6 text-center">
            <h1 className="text-xl md:text-2xl font-bold font-sans text-text-primary tracking-tight">
              Agentic E2E Testing Platform
            </h1>
            <p className="text-sm text-text-secondary mt-1">
              Configure parameters to infer and execute AI-powered visual, content, and functional E2E test runs.
            </p>
          </div>
          <ControlPanel />
        </div>
      </main>
    </div>
  );
}

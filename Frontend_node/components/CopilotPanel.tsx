'use client';

import React, { useState } from 'react';
import { chatWithFlowCopilot } from '@/lib/api';
import { Sparkles, Send, Loader2, Bot, User, ArrowRight } from 'lucide-react';

interface CopilotPanelProps {
  flowId: string;
  onFlowUpdate: (steps: any[]) => void;
  onNewFlowCreated: (newFlow: any) => void;
}

export function CopilotPanel({ flowId, onFlowUpdate, onNewFlowCreated }: CopilotPanelProps) {
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'assistant'; text: string }>>([
    { 
      sender: 'assistant', 
      text: "Hi! I'm your AI E2E QA Copilot. Ask me to append steps, verify values, check selectors, or duplicate this flow into negative/variant test cases!" 
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await chatWithFlowCopilot(flowId, userMsg);
      setMessages(prev => [...prev, { sender: 'assistant', text: res.explanation }]);

      if (res.action === 'modify_current' && res.steps) {
        onFlowUpdate(res.steps);
      } else if (res.action === 'create_new_variant' && res.newFlow) {
        onNewFlowCreated(res.newFlow);
      }
    } catch (err: any) {
      setError(err.message || 'Copilot transaction failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleChipClick = (suggestion: string) => {
    setInput(suggestion);
  };

  return (
    <div className="flex flex-col h-full bg-bg-surface select-none">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[calc(100vh-210px)] min-h-[150px]">
        {messages.map((msg, idx) => (
          <div 
            key={idx} 
            className={`flex gap-2.5 items-start max-w-[85%] ${
              msg.sender === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
            }`}
          >
            <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
              msg.sender === 'user' ? 'bg-bg-subtle text-text-secondary' : 'bg-accent-light text-accent'
            }`}>
              {msg.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
            </div>
            <div className={`p-3 rounded-lg text-xs leading-relaxed ${
              msg.sender === 'user' 
                ? 'bg-accent text-white rounded-tr-none' 
                : 'bg-bg-subtle text-text-primary rounded-tl-none border border-border-light'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-2.5 items-start mr-auto">
            <div className="w-6 h-6 rounded-full bg-accent-light text-accent flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="bg-bg-subtle p-3 rounded-lg text-xs border border-border-light text-text-tertiary flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
              <span>Analyzing elements...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-2.5 bg-fail-bg border border-fail-border text-fail text-[11px] rounded-lg">
            {error}
          </div>
        )}
      </div>

      {/* Suggested chips */}
      <div className="px-4 py-1.5 border-t border-border-light bg-bg-page flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        {[
          'Add screen capture',
          'Validate element error',
          'Create negative variant',
          'Insert click delays',
        ].map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => handleChipClick(chip)}
            className="whitespace-nowrap px-2.5 py-1 border border-border-light bg-bg-surface rounded-full text-[10px] text-text-secondary hover:bg-accent-light hover:text-accent transition-colors cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Form area */}
      <form onSubmit={handleSend} className="p-3 border-t border-border-light flex gap-2 items-center flex-none bg-bg-surface">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask copilot to edit nodes..."
          className="flex-1 bg-bg-subtle text-text-primary border border-border-default rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent placeholder-text-tertiary"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="w-8 h-8 rounded-lg bg-accent text-white hover:opacity-95 transition-all flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}

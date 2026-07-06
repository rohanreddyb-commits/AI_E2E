import { useState, useEffect, useRef } from 'react';
import { MessageCircle, Send, Loader2 } from 'lucide-react';
import { chatInteraction } from '../../lib/api';
import { useRunStore } from '../../lib/store';
import { ChatMessage } from './ChatMessage';
import { QuickActions } from './QuickActions';

export function ChatPanel() {
  const runId = useRunStore((state) => state.runId);
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'assistant'; text: string }>>([
    {
      sender: 'assistant',
      text: "Hello! I am your local AI test assistant. I have full context of this E2E test session. Let me know how I can help diagnose failures or suggest frontend fixes."
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [sending, setSending] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  // Keyboard shortcut listener (Cmd+K / Ctrl+K to focus, Esc to blur)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || sending) return;

    // Append user message
    setMessages((prev) => [...prev, { sender: 'user', text: textToSend }]);
    setInputVal('');
    setSending(true);

    try {
      const response = await chatInteraction(runId, textToSend);
      // Append AI response
      setMessages((prev) => [...prev, { sender: 'assistant', text: response.response }]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev, 
        { 
          sender: 'assistant', 
          text: `Error communicating with local AI model: ${err.message || 'Unknown error'}` 
        }
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface-panel border border-border-default rounded-lg overflow-hidden shadow-md">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border-subtle bg-surface-elevated text-accent-purple-text">
        <MessageCircle className="w-4 h-4" />
        <span className="text-sm font-sans font-bold tracking-tight">
          AI Testing Assistant
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin">
        {messages.map((msg, index) => (
          <ChatMessage 
            key={index}
            sender={msg.sender}
            message={msg.text}
          />
        ))}
        {sending && (
          <div className="flex items-center gap-2 text-text-tertiary text-xs italic font-sans p-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-accent-purple" />
            Thinking...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Inputs Section */}
      <div className="p-4 border-t border-border-subtle bg-surface-base space-y-3">
        <QuickActions onActionClick={handleSendMessage} />
        
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputVal);
          }}
          className="relative flex items-center bg-surface-elevated border border-border-default rounded-md focus-within:ring-2 focus-within:ring-accent-purple/50 transition-shadow overflow-hidden"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="Ask a question or request a targeted sweep... (Cmd+K)"
            aria-label="Chat with test assistant"
            className="flex-1 bg-transparent px-3 py-2 text-xs font-sans text-text-primary placeholder-text-tertiary outline-none border-none"
          />
          <button
            type="submit"
            disabled={!inputVal.trim() || sending}
            aria-label="Send message"
            className="px-3 text-text-tertiary hover:text-accent-purple disabled:text-text-disabled transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
export default ChatPanel;

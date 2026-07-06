import { cn } from '@/lib/utils';

interface ChatMessageProps {
  sender: 'user' | 'assistant';
  message: string;
}

export function ChatMessage({ sender, message }: ChatMessageProps) {
  const isUser = sender === 'user';

  return (
    <div
      className={cn(
        "flex w-full",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-md p-2.5 border text-[13px] font-sans leading-relaxed break-words",
          isUser
            ? "bg-accent-purple-bg border-accent-purple-border text-text-primary text-right"
            : "bg-surface-elevated border-border-subtle text-text-primary text-left"
        )}
      >
        <span className="whitespace-pre-line">{message}</span>
      </div>
    </div>
  );
}
export default ChatMessage;

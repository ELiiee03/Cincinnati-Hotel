export function TypingIndicator() {
  return (
    <div className="flex items-center space-x-1.5 px-5 py-4 bg-card border border-secondary/20 rounded-[16px_16px_16px_4px] w-fit mb-6 shadow-xl">
      <div className="w-2 h-2 bg-primary rounded-full typing-dot" style={{ animationDelay: '0s' }} />
      <div className="w-2 h-2 bg-primary rounded-full typing-dot" style={{ animationDelay: '0.15s' }} />
      <div className="w-2 h-2 bg-primary rounded-full typing-dot" style={{ animationDelay: '0.3s' }} />
    </div>
  );
}

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Bot,
  Plus,
  Send,
  Trash2,
  RotateCcw,
  Sparkles,
  MessageSquare,
  ChevronDown,
  Wrench,
  WifiOff,
  X,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { useAiStore, toChatMessages } from '@/stores/aiStore';
import { useDashboardStore, useTeamStore } from '@/stores';
import { MarkdownRenderer } from '@/components/ai/MarkdownRenderer';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { checkHealth, chatStream } from '@/services/ai';
import { cn } from '@/utils';

// ─── Suggested prompts ────────────────────────────────────────────────────────

const SUGGESTED_PROMPTS = [
  { icon: '📊', label: 'Project summary', prompt: 'Give me a summary of all active projects and their current status.' },
  { icon: '⚠️', label: 'Overdue tasks', prompt: 'Which tasks are overdue and who is responsible for them?' },
  { icon: '👥', label: 'Team workload', prompt: 'Who has the highest workload? Is anyone overloaded or underutilized?' },
  { icon: '🎯', label: 'Weekly priorities', prompt: 'What should we prioritize this week based on deadlines and task status?' },
  { icon: '🔴', label: 'At-risk projects', prompt: 'Which projects are falling behind or at risk of missing their deadline?' },
  { icon: '📈', label: 'Productivity summary', prompt: 'Give me a team productivity and task completion rate summary.' },
];

// ─── Loading dots ──────────────────────────────────────────────────────────────

const TypingIndicator: React.FC = () => (
  <div className="flex items-center gap-1 px-1 py-2">
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] opacity-70 animate-bounce"
        style={{ animationDelay: `${i * 0.15}s`, animationDuration: '0.9s' }}
      />
    ))}
  </div>
);

// ─── Tool call badge ──────────────────────────────────────────────────────────

const ToolBadge: React.FC<{ tool: string }> = ({ tool }) => {
  const [expanded, setExpanded] = useState(false);
  const label = tool.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <button
      onClick={() => setExpanded((e) => !e)}
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--accent-s)] text-[var(--accent)] border border-[var(--accent)]/20 hover:bg-[var(--accent)]/20 transition-colors"
    >
      <Wrench size={9} />
      {label}
      <ChevronDown size={9} className={cn('transition-transform', expanded && 'rotate-180')} />
    </button>
  );
};

// ─── Message bubble ───────────────────────────────────────────────────────────

interface MessageBubbleProps {
  msg: ReturnType<typeof useAiStore.getState>['conversations'][number]['messages'][number];
  onRetry?: () => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ msg, onRetry }) => {
  const isUser = msg.role === 'user';

  return (
    <div className={cn('flex gap-3 group', isUser && 'flex-row-reverse')}>
      {/* Avatar */}
      <div className="shrink-0 mt-0.5">
        {isUser ? (
          <Avatar name="You" size="sm" />
        ) : (
          <div className="w-7 h-7 rounded-full bg-[var(--accent)] flex items-center justify-center shrink-0 shadow-sm">
            <Bot size={14} className="text-white" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className={cn('flex-1 min-w-0 max-w-[85%]', isUser && 'flex flex-col items-end')}>
        {isUser ? (
          <div className="bg-[var(--accent)] text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed">
            {msg.content}
          </div>
        ) : (
          <div className={cn(
            'bg-[var(--surface-el)] border border-[var(--border)] rounded-2xl rounded-tl-sm px-4 py-3',
            msg.error && 'border-[var(--danger)] bg-[#1c0505]'
          )}>
            {msg.isStreaming && !msg.content ? (
              <TypingIndicator />
            ) : msg.error ? (
              <div className="flex items-start gap-2">
                <AlertTriangle size={14} className="text-[var(--danger)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-[var(--danger)]">{msg.content || 'Something went wrong.'}</p>
                  {onRetry && (
                    <button
                      onClick={onRetry}
                      className="mt-2 flex items-center gap-1 text-xs text-[var(--danger)] hover:opacity-80 transition-opacity"
                    >
                      <RotateCcw size={11} /> Retry
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <MarkdownRenderer content={msg.content} />
                {msg.isStreaming && <TypingIndicator />}
              </>
            )}
          </div>
        )}

        {/* Tool calls + meta */}
        {!isUser && !msg.isStreaming && (msg.toolCalls?.length || msg.isMock) && (
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5 px-1">
            {msg.toolCalls?.map((tc, i) => <ToolBadge key={i} tool={tc.tool} />)}
            {msg.isMock && (
              <span className="inline-flex items-center gap-1 text-[10px] text-[var(--txt-m)] px-2 py-0.5 rounded-full bg-[var(--surface-el)] border border-[var(--border)]">
                <WifiOff size={9} /> Mock mode
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Main AI Page ─────────────────────────────────────────────────────────────

export const AIPage: React.FC = () => {
  const store = useAiStore();
  const { projects, tasks } = useDashboardStore();
  const { members } = useTeamStore();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const messages = store.activeMessages();
  const activeConv = store.activeConversation();
  const { backendConnected, aiEnabled } = store;

  // Health check on mount
  useEffect(() => {
    checkHealth().then((h) => {
      if (h) store.setBackendStatus(true, h.ai_enabled);
      else store.setBackendStatus(false, false);
    });
  }, []);

  // Auto-create a conversation if none exists
  useEffect(() => {
    if (store.conversations.length === 0) {
      store.newConversation();
    } else if (!store.activeConversationId) {
      store.selectConversation(store.conversations[0].id);
    }
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, messages[messages.length - 1]?.content]);

  const contextData = {
    projects: projects as unknown[],
    tasks: tasks as unknown[],
    members: members as unknown[],
  };

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setInput('');
    setLoading(true);

    // Ensure we have an active conversation
    if (!store.activeConversationId) store.newConversation();

    store.addUserMessage(trimmed);
    const assistantId = store.addAssistantMessage('');

    const history = toChatMessages(store.activeMessages().slice(0, -1));

    const ab = new AbortController();
    abortRef.current = ab;

    const toolCalls: Array<{ tool: string }> = [];
    let isMock = false;

    try {
      await chatStream(
        [...history, { role: 'user', content: trimmed }],
        contextData,
        (chunk) => {
          if (chunk.type === 'text' && chunk.content) {
            store.appendToLastAssistant(chunk.content);
          } else if (chunk.type === 'tool_call' && chunk.tool) {
            toolCalls.push({ tool: chunk.tool });
          } else if (chunk.type === 'done') {
            if (chunk.tool_calls) toolCalls.push(...chunk.tool_calls.map((tc) => ({ tool: tc.tool })));
            isMock = chunk.mock ?? false;
          } else if (chunk.type === 'error') {
            store.updateAssistantContent(assistantId, chunk.message || 'An error occurred.');
            store.finalizeAssistant(assistantId, [], false, true);
            setLoading(false);
            return;
          }
        },
        ab.signal
      );
      store.finalizeAssistant(assistantId, toolCalls, isMock);
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        store.finalizeAssistant(assistantId, toolCalls, isMock);
      } else {
        const msg = err instanceof Error ? err.message : 'Connection failed. Is the backend running?';
        store.updateAssistantContent(assistantId, msg);
        store.finalizeAssistant(assistantId, [], false, true);
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [loading, store, contextData]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setLoading(false);
  };

  const handleNewConversation = () => {
    store.newConversation();
    setInput('');
  };

  // Status badge
  const statusBadge = (() => {
    if (backendConnected === null) return null;
    if (!backendConnected) return { label: 'Backend offline', color: 'text-[var(--danger)]', icon: WifiOff };
    if (!aiEnabled) return { label: 'Mock mode — add API key', color: 'text-[var(--warning)]', icon: AlertTriangle };
    return { label: 'Gemini 2.0 Flash', color: 'text-[var(--success)]', icon: CheckCircle2 };
  })();

  return (
    <div className="flex h-[calc(100vh-60px)] overflow-hidden animate-fade-in">
      {/* ── Sidebar ── */}
      <div className={cn(
        'flex flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-all duration-200 shrink-0',
        sidebarOpen ? 'w-56' : 'w-0 overflow-hidden'
      )}>
        <div className="p-3 border-b border-[var(--border)] flex items-center gap-2">
          <Button variant="primary" size="xs" leftIcon={<Plus size={12} />} onClick={handleNewConversation} className="flex-1">
            New chat
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
          {store.conversations.length === 0 && (
            <p className="text-xs text-[var(--txt-m)] px-2 py-4 text-center">No conversations yet</p>
          )}
          {store.conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => store.selectConversation(conv.id)}
              className={cn(
                'w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-medium transition-colors group',
                conv.id === store.activeConversationId
                  ? 'bg-[var(--accent-s)] text-[var(--accent)]'
                  : 'text-[var(--txt-2)] hover:bg-[var(--surface-el)] hover:text-[var(--txt)]'
              )}
            >
              <MessageSquare size={12} className="shrink-0" />
              <span className="flex-1 truncate">{conv.title}</span>
              <button
                onClick={(e) => { e.stopPropagation(); store.deleteConversation(conv.id); }}
                className="opacity-0 group-hover:opacity-100 text-[var(--txt-m)] hover:text-[var(--danger)] transition-all"
                aria-label="Delete conversation"
              >
                <X size={11} />
              </button>
            </button>
          ))}
        </div>

        {/* Status */}
        {statusBadge && (
          <div className="p-3 border-t border-[var(--border)]">
            <div className={cn('flex items-center gap-1.5 text-[10px] font-medium', statusBadge.color)}>
              <statusBadge.icon size={11} />
              {statusBadge.label}
            </div>
          </div>
        )}
      </div>

      {/* ── Main chat area ── */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Chat header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)] shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen((o) => !o)}
              className="text-[var(--txt-m)] hover:text-[var(--txt)] transition-colors"
              aria-label="Toggle sidebar"
            >
              <MessageSquare size={16} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--accent)] flex items-center justify-center">
                <Bot size={14} className="text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--txt)]">NEXUS AI</p>
                <p className="text-[10px] text-[var(--txt-m)]">Project Intelligence Assistant</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeConv && messages.length > 0 && (
              <button
                onClick={store.clearConversation}
                className="flex items-center gap-1.5 text-xs text-[var(--txt-m)] hover:text-[var(--danger)] transition-colors px-2 py-1 rounded-lg hover:bg-[#1c0505]"
                aria-label="Clear conversation"
              >
                <Trash2 size={13} /> Clear
              </button>
            )}
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full pb-20">
              {/* Welcome */}
              <div className="w-14 h-14 rounded-2xl bg-[var(--accent)] flex items-center justify-center mb-4 shadow-lg shadow-[var(--accent)]/20">
                <Bot size={28} className="text-white" />
              </div>
              <h2 className="text-xl font-bold text-[var(--txt)] mb-1">NEXUS AI Assistant</h2>
              <p className="text-sm text-[var(--txt-m)] mb-8 text-center max-w-xs">
                Ask me anything about your projects, tasks, and team. I analyse your real NEXUS data.
              </p>

              {/* Suggested prompts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-xl">
                {SUGGESTED_PROMPTS.map((s) => (
                  <button
                    key={s.prompt}
                    onClick={() => sendMessage(s.prompt)}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 rounded-xl text-left',
                      'bg-[var(--surface-el)] border border-[var(--border)]',
                      'hover:border-[var(--accent)]/40 hover:bg-[var(--accent-s)] transition-all duration-150 group'
                    )}
                  >
                    <span className="text-lg">{s.icon}</span>
                    <div>
                      <p className="text-xs font-semibold text-[var(--txt)] group-hover:text-[var(--accent)] transition-colors">{s.label}</p>
                      <p className="text-[10px] text-[var(--txt-m)] line-clamp-1">{s.prompt}</p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Data context summary */}
              <div className="mt-6 flex items-center gap-4 text-xs text-[var(--txt-m)]">
                <span className="flex items-center gap-1"><Sparkles size={12} className="text-[var(--accent)]" />{projects.length} projects</span>
                <span>·</span>
                <span>{tasks.length} tasks</span>
                <span>·</span>
                <span>{members.length} team members</span>
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  msg={msg}
                  onRetry={msg.error && msg.role === 'assistant'
                    ? () => {
                        // Find the previous user message
                        const idx = messages.indexOf(msg);
                        const userMsg = messages.slice(0, idx).reverse().find((m) => m.role === 'user');
                        if (userMsg) sendMessage(userMsg.content);
                      }
                    : undefined}
                />
              ))}
              <div ref={bottomRef} />
            </>
          )}
        </div>

        {/* Input area */}
        <div className="p-4 border-t border-[var(--border)] bg-[var(--surface)] shrink-0">
          <div className="flex items-end gap-3 max-w-3xl mx-auto">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about projects, tasks, team workload…"
                rows={1}
                disabled={loading}
                className={cn(
                  'w-full px-4 py-3 pr-12 rounded-xl text-sm resize-none',
                  'bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)]',
                  'placeholder:text-[var(--txt-m)] outline-none',
                  'focus:border-[var(--accent)] transition-colors',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  'max-h-40 overflow-y-auto'
                )}
                style={{ minHeight: 48 }}
                onInput={(e) => {
                  const el = e.currentTarget;
                  el.style.height = 'auto';
                  el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
                }}
                aria-label="Message input"
              />
              <span className="absolute right-3 bottom-3 text-[10px] text-[var(--txt-m)]">⏎ send</span>
            </div>

            {loading ? (
              <button
                onClick={handleStop}
                className="w-10 h-10 rounded-xl bg-[var(--danger)] text-white flex items-center justify-center hover:opacity-90 transition-opacity shrink-0"
                aria-label="Stop generation"
              >
                <X size={16} />
              </button>
            ) : (
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim()}
                className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center transition-all shrink-0',
                  input.trim()
                    ? 'bg-[var(--accent)] text-white hover:bg-[var(--accent-h)] shadow-sm'
                    : 'bg-[var(--surface-el)] text-[var(--txt-m)] border border-[var(--border)] cursor-not-allowed'
                )}
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            )}
          </div>

          <p className="text-center text-[10px] text-[var(--txt-m)] mt-2">
            AI analyses your live NEXUS data · Read-only · Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
};

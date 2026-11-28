import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ChatMessage, ToolCallInfo } from '@/services/ai';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: ToolCallInfo[];
  isMock?: boolean;
  isStreaming?: boolean;
  error?: boolean;
  timestamp: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: AiMessage[];
  createdAt: number;
  updatedAt: number;
}

// ─── Store ────────────────────────────────────────────────────────────────────

interface AiState {
  conversations: Conversation[];
  activeConversationId: string | null;
  backendConnected: boolean | null; // null = unknown
  aiEnabled: boolean | null;

  setBackendStatus: (connected: boolean, aiEnabled: boolean) => void;

  newConversation: () => string;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;

  addUserMessage: (content: string) => string; // returns message id
  addAssistantMessage: (content: string) => string;
  appendToLastAssistant: (chunk: string) => void;
  finalizeAssistant: (id: string, toolCalls: ToolCallInfo[], isMock: boolean, error?: boolean) => void;
  updateAssistantContent: (id: string, content: string) => void;

  clearConversation: () => void;

  activeMessages: () => AiMessage[];
  activeConversation: () => Conversation | null;
}

function makeId() { return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

function titleFromMessage(msg: string): string {
  const clean = msg.trim().replace(/[^a-zA-Z0-9 ?]/g, '').trim();
  return clean.length > 48 ? clean.slice(0, 46) + '…' : clean || 'New conversation';
}

export const useAiStore = create<AiState>()(
  persist(
    (set, get) => ({
      conversations: [],
      activeConversationId: null,
      backendConnected: null,
      aiEnabled: null,

      setBackendStatus: (connected, aiEnabled) =>
        set({ backendConnected: connected, aiEnabled }),

      newConversation: () => {
        const id = makeId();
        const conv: Conversation = {
          id,
          title: 'New conversation',
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((s) => ({ conversations: [conv, ...s.conversations], activeConversationId: id }));
        return id;
      },

      selectConversation: (id) => set({ activeConversationId: id }),

      deleteConversation: (id) =>
        set((s) => {
          const remaining = s.conversations.filter((c) => c.id !== id);
          const nextActive = s.activeConversationId === id
            ? (remaining[0]?.id ?? null)
            : s.activeConversationId;
          return { conversations: remaining, activeConversationId: nextActive };
        }),

      addUserMessage: (content) => {
        const id = makeId();
        const msg: AiMessage = { id, role: 'user', content, timestamp: Date.now() };
        set((s) => {
          const convId = s.activeConversationId;
          if (!convId) return s;
          return {
            conversations: s.conversations.map((c) =>
              c.id !== convId ? c : {
                ...c,
                title: c.messages.length === 0 ? titleFromMessage(content) : c.title,
                messages: [...c.messages, msg],
                updatedAt: Date.now(),
              }
            ),
          };
        });
        return id;
      },

      addAssistantMessage: (content) => {
        const id = makeId();
        const msg: AiMessage = { id, role: 'assistant', content, isStreaming: true, timestamp: Date.now() };
        set((s) => {
          const convId = s.activeConversationId;
          if (!convId) return s;
          return {
            conversations: s.conversations.map((c) =>
              c.id !== convId ? c : { ...c, messages: [...c.messages, msg], updatedAt: Date.now() }
            ),
          };
        });
        return id;
      },

      appendToLastAssistant: (chunk) => {
        set((s) => {
          const convId = s.activeConversationId;
          if (!convId) return s;
          return {
            conversations: s.conversations.map((c) => {
              if (c.id !== convId) return c;
              const msgs = [...c.messages];
              const last = msgs[msgs.length - 1];
              if (!last || last.role !== 'assistant') return c;
              msgs[msgs.length - 1] = { ...last, content: last.content + chunk };
              return { ...c, messages: msgs };
            }),
          };
        });
      },

      finalizeAssistant: (id, toolCalls, isMock, error) => {
        set((s) => {
          const convId = s.activeConversationId;
          if (!convId) return s;
          return {
            conversations: s.conversations.map((c) => {
              if (c.id !== convId) return c;
              return {
                ...c,
                messages: c.messages.map((m) =>
                  m.id !== id ? m : { ...m, isStreaming: false, toolCalls, isMock, error }
                ),
              };
            }),
          };
        });
      },

      updateAssistantContent: (id, content) => {
        set((s) => {
          const convId = s.activeConversationId;
          if (!convId) return s;
          return {
            conversations: s.conversations.map((c) => {
              if (c.id !== convId) return c;
              return {
                ...c,
                messages: c.messages.map((m) => (m.id !== id ? m : { ...m, content })),
              };
            }),
          };
        });
      },

      clearConversation: () => {
        set((s) => {
          const convId = s.activeConversationId;
          if (!convId) return s;
          return {
            conversations: s.conversations.map((c) =>
              c.id !== convId ? c : { ...c, messages: [], updatedAt: Date.now() }
            ),
          };
        });
      },

      activeMessages: () => {
        const { conversations, activeConversationId } = get();
        return conversations.find((c) => c.id === activeConversationId)?.messages ?? [];
      },

      activeConversation: () => {
        const { conversations, activeConversationId } = get();
        return conversations.find((c) => c.id === activeConversationId) ?? null;
      },
    }),
    {
      name: 'nexus-ai',
      partialize: (s) => ({ conversations: s.conversations, activeConversationId: s.activeConversationId }),
    }
  )
);

// ─── Selector: serialize messages for API ────────────────────────────────────

export function toChatMessages(messages: AiMessage[]): ChatMessage[] {
  return messages
    .filter((m) => !m.error && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content }));
}

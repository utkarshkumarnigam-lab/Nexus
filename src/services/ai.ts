/**
 * AI Service Layer — communicates with the FastAPI backend.
 * API keys are NEVER sent from the frontend; they live in backend/.env
 */

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ToolCallInfo {
  tool: string;
  args?: Record<string, unknown>;
}

export interface ChatResponse {
  content: string;
  tool_calls: ToolCallInfo[];
  mock: boolean;
  error?: string;
}

export interface StreamChunk {
  type: 'text' | 'tool_call' | 'done' | 'error';
  content?: string;
  tool?: string;
  tool_calls?: ToolCallInfo[];
  mock?: boolean;
  message?: string;
}

export interface ContextData {
  projects: unknown[];
  tasks: unknown[];
  members: unknown[];
}

const BASE_URL = '/api';

// ─── Health check ─────────────────────────────────────────────────────────────

export async function checkHealth(): Promise<{ status: string; ai_enabled: boolean; model: string } | null> {
  try {
    const res = await fetch(`${BASE_URL}/health`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

// ─── Streaming chat ───────────────────────────────────────────────────────────

export async function chatStream(
  messages: ChatMessage[],
  contextData: ContextData,
  onChunk: (chunk: StreamChunk) => void,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch(`${BASE_URL}/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, context_data: contextData }),
    signal,
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => 'Unknown error');
    throw new Error(`Backend error ${res.status}: ${errorText}`);
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data: ')) continue;
      try {
        const chunk: StreamChunk = JSON.parse(trimmed.slice(6));
        onChunk(chunk);
        if (chunk.type === 'done' || chunk.type === 'error') return;
      } catch {
        // skip malformed line
      }
    }
  }
}

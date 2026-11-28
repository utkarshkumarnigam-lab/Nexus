"""
Nexus AI Backend — FastAPI + Gemini 2.0 Flash

Run:
  uvicorn main:app --reload --port 8000

Requires:
  pip install fastapi uvicorn python-dotenv google-generativeai
"""

import json
import logging
import os
import secrets
from typing import Any, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, field_validator

from tools import TOOL_DECLARATIONS, execute_tool

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("nexus")

# ─── Config ───────────────────────────────────────────────────────────────────

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
ALLOWED_ORIGINS = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176,http://localhost:5177",
).split(",")

# Optional: protect the API with a shared secret.
# Set NEXUS_API_SECRET in backend/.env for production deployments.
# Leave blank (default) for local development — no auth required.
NEXUS_API_SECRET = os.getenv("NEXUS_API_SECRET", "")

MAX_MESSAGES = 50          # Reject requests with too many messages
MAX_CONTENT_LENGTH = 8192  # Characters per message


# ─── Auth ─────────────────────────────────────────────────────────────────────


async def verify_api_key(x_api_key: Optional[str] = Header(None)) -> None:
    """Check X-API-Key header if NEXUS_API_SECRET is configured.

    When NEXUS_API_SECRET is blank (default), all requests are allowed —
    suitable for local development. Set it in backend/.env for production.
    """
    if NEXUS_API_SECRET and not secrets.compare_digest(
        x_api_key or "", NEXUS_API_SECRET
    ):
        logger.warning("Unauthorized request — invalid or missing API key")
        raise HTTPException(status_code=401, detail="Unauthorized")

SYSTEM_PROMPT = """You are the NEXUS AI Assistant — an intelligent project intelligence layer for the NEXUS project management platform.

You have access to real-time data tools that query the user's actual projects, tasks, and team members.
Always call the appropriate tools before answering data questions. Never invent statistics.

Your personality:
- Professional, concise, and insightful
- Distinguish clearly between retrieved facts and AI interpretation
- Provide actionable recommendations grounded in real data
- Use markdown formatting: bold for key metrics, bullet lists for tasks/members, headers for sections
- When recommending actions, explain the data-driven reason

Tool usage guidelines:
- For project questions: use get_projects or get_project_details
- For task questions: use get_tasks or get_overdue_tasks
- For team/workload questions: use get_team_members or get_member_workload
- For statistics: use get_task_statistics or get_project_progress
- For activity: use get_recent_activity
- You may call multiple tools in a single response when needed

You are READ-ONLY. Never claim to create, modify, or delete data.
If a user asks you to perform an action, explain what you would recommend and ask them to do it in the app."""

# ─── Models ───────────────────────────────────────────────────────────────────


class Message(BaseModel):
    role: str  # "user" | "assistant"
    content: str

    @field_validator("role")
    @classmethod
    def valid_role(cls, v: str) -> str:
        if v not in ("user", "assistant"):
            raise ValueError("role must be 'user' or 'assistant'")
        return v

    @field_validator("content")
    @classmethod
    def content_length(cls, v: str) -> str:
        if len(v) > MAX_CONTENT_LENGTH:
            raise ValueError(f"Message content exceeds {MAX_CONTENT_LENGTH} characters")
        return v


class ContextData(BaseModel):
    projects: list[dict[str, Any]] = []
    tasks: list[dict[str, Any]] = []
    members: list[dict[str, Any]] = []


class ChatRequest(BaseModel):
    messages: list[Message]
    context_data: ContextData

    @field_validator("messages")
    @classmethod
    def at_least_one(cls, v: list) -> list:
        if not v:
            raise ValueError("messages must not be empty")
        if len(v) > MAX_MESSAGES:
            raise ValueError(f"Too many messages (max {MAX_MESSAGES})")
        return v


# ─── App ──────────────────────────────────────────────────────────────────────

app = FastAPI(title="Nexus AI Backend", version="1.0.0")app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Mock responses (no API key) ─────────────────────────────────────────────


def mock_response(user_message: str, ctx: ContextData) -> str:
    msg = user_message.lower()
    projects = ctx.projects
    tasks = ctx.tasks
    members = ctx.members

    from datetime import date
    today = date.today().isoformat()

    def is_overdue(t: dict) -> bool:
        return t.get("status") != "done" and bool(t.get("dueDate")) and t.get("dueDate", "9999") < today

    if any(w in msg for w in ["overdue", "late", "past due"]):
        overdue = [t for t in tasks if is_overdue(t)]
        if not overdue:
            return "✅ **Great news!** No tasks are currently overdue."
        lines = [f"⚠️ **{len(overdue)} overdue task{'s' if len(overdue)!=1 else ''}** found:\n"]
        for t in overdue[:8]:
            lines.append(f"- **{t.get('title')}** · {t.get('priority','').upper()} priority · due {t.get('dueDate')} · assigned to {t.get('assignee',{}).get('name','?')} ({t.get('projectName','')})")
        lines.append("\n*I'm running in mock mode. Connect a Gemini API key for full AI analysis.*")
        return "\n".join(lines)

    if any(w in msg for w in ["workload", "busy", "overloaded", "utiliz"]):
        from collections import defaultdict
        wl: dict = defaultdict(lambda: {"total": 0, "done": 0})
        for t in tasks:
            name = t.get("assignee", {}).get("name", "?")
            wl[name]["total"] += 1
            if t.get("status") == "done":
                wl[name]["done"] += 1
        lines = ["## 👥 Team Workload Summary\n"]
        for name, stats in sorted(wl.items(), key=lambda x: -x[1]["total"]):
            total, done = stats["total"], stats["done"]
            pct = round((done/total)*100) if total else 0
            level = "🔴 High" if total > 4 else "🟡 Balanced" if total > 2 else "🟢 Light"
            lines.append(f"- **{name}**: {total} tasks ({done} done, {pct}% complete) · {level}")
        lines.append("\n*Mock mode — connect Gemini API for detailed recommendations.*")
        return "\n".join(lines)

    if any(w in msg for w in ["project", "status", "progress", "behind"]):
        lines = ["## 📊 Project Overview\n"]
        for p in projects:
            status_emoji = {"active": "🟢", "planning": "🟡", "paused": "⏸️", "completed": "✅"}.get(p.get("status",""), "•")
            lines.append(f"{status_emoji} **{p.get('name')}** — {p.get('progress',0)}% complete · {p.get('status').upper()} · due {p.get('dueDate','?')}")
        lines.append("\n*Mock mode — connect Gemini API for in-depth project intelligence.*")
        return "\n".join(lines)

    if any(w in msg for w in ["prioriti", "focus", "this week", "important"]):
        critical = [t for t in tasks if t.get("priority") in ("critical","high") and t.get("status") != "done"]
        overdue = [t for t in tasks if is_overdue(t)]
        lines = ["## 🎯 This Week's Priorities\n"]
        if overdue:
            lines.append(f"**1. Clear {len(overdue)} overdue tasks** — these are blocking progress:")
            for t in overdue[:3]:
                lines.append(f"   - {t.get('title')} (assigned to {t.get('assignee',{}).get('name','?')})")
        if critical:
            lines.append(f"\n**2. {len(critical)} high/critical tasks** in progress need attention:")
            for t in critical[:4]:
                lines.append(f"   - {t.get('title')} · {t.get('priority').upper()} · due {t.get('dueDate','?')}")
        lines.append("\n*Mock mode — add your Gemini API key for AI-powered recommendations.*")
        return "\n".join(lines)

    if any(w in msg for w in ["team", "member", "who"]):
        active = [m for m in members if m.get("status") == "active"]
        lines = [f"## 👤 Team ({len(active)} active members)\n"]
        for m in active:
            mt = [t for t in tasks if t.get("assignee",{}).get("id") == m.get("id")]
            lines.append(f"- **{m.get('name')}** · {m.get('role')} · {len(mt)} tasks assigned")
        lines.append("\n*Mock mode — connect Gemini API for team intelligence.*")
        return "\n".join(lines)

    # Default summary
    total = len(tasks)
    done = sum(1 for t in tasks if t.get("status") == "done")
    overdue_count = sum(1 for t in tasks if is_overdue(t))
    pct = round((done/total)*100) if total else 0
    return f"""## 👋 NEXUS AI Assistant

Here's a quick snapshot of your workspace:

- **{len(projects)} projects** · {sum(1 for p in projects if p.get('status')=='active')} active
- **{total} tasks** · {done} completed ({pct}%) · {overdue_count} overdue
- **{len([m for m in members if m.get('status')=='active'])} active team members**

> ⚠️ **Mock mode**: I'm responding with local analysis. Add a `GEMINI_API_KEY` to the backend `.env` file for full AI-powered intelligence.

**Try asking me:**
- *"Which tasks are overdue?"*
- *"Who has the highest workload?"*
- *"What should we prioritize this week?"*
- *"Give me a project status summary"*"""


# ─── Routes ───────────────────────────────────────────────────────────────────


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "ai_enabled": bool(GEMINI_API_KEY),
        "model": "gemini-2.0-flash" if GEMINI_API_KEY else "mock",
    }


@app.post("/api/chat")
async def chat(req: ChatRequest, _: None = Depends(verify_api_key)):
    ctx_dict = req.context_data.model_dump()

    if not GEMINI_API_KEY:
        last_msg = req.messages[-1].content
        return {
            "content": mock_response(last_msg, req.context_data),
            "tool_calls": [],
            "mock": True,
        }

    try:
        import google.generativeai as genai

        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel(
            model_name="gemini-2.0-flash",
            tools=TOOL_DECLARATIONS,
            system_instruction=SYSTEM_PROMPT,
        )

        # Build chat history (all messages except the last)
        history = []
        for msg in req.messages[:-1]:
            role = "model" if msg.role == "assistant" else "user"
            history.append({"role": role, "parts": [msg.content]})

        chat_session = model.start_chat(history=history)
        response = chat_session.send_message(req.messages[-1].content)

        tool_calls_made = []
        max_iterations = 5

        for _ in range(max_iterations):
            if not response.candidates:
                break
            parts = response.candidates[0].content.parts
            fc_parts = [p for p in parts if hasattr(p, "function_call") and p.function_call.name]
            if not fc_parts:
                break

            tool_response_parts = []
            for part in fc_parts:
                fc = part.function_call
                tool_name = fc.name
                tool_args = dict(fc.args) if fc.args else {}

                tool_result = execute_tool(tool_name, tool_args, ctx_dict)
                tool_calls_made.append(
                    {"tool": tool_name, "args": tool_args, "result": tool_result}
                )

                tool_response_parts.append(
                    genai.protos.Part(
                        function_response=genai.protos.FunctionResponse(
                            name=tool_name,
                            response={"result": json.dumps(tool_result)},
                        )
                    )
                )

            response = chat_session.send_message(tool_response_parts)

        final_text = response.text if response.text else "I couldn't generate a response. Please try again."

        return {
            "content": final_text,
            "tool_calls": tool_calls_made,
            "mock": False,
        }

    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/api/chat/stream")
async def chat_stream(req: ChatRequest, _: None = Depends(verify_api_key)):
    """SSE streaming endpoint — streams the final text token-by-token."""
    ctx_dict = req.context_data.model_dump()

    async def generate():
        if not GEMINI_API_KEY:
            last_msg = req.messages[-1].content
            mock = mock_response(last_msg, req.context_data)
            # Simulate streaming word by word
            words = mock.split(" ")
            for i, word in enumerate(words):
                chunk = word + (" " if i < len(words) - 1 else "")
                yield f"data: {json.dumps({'type': 'text', 'content': chunk})}\n\n"
            yield f"data: {json.dumps({'type': 'done', 'tool_calls': [], 'mock': True})}\n\n"
            return

        try:
            import google.generativeai as genai

            genai.configure(api_key=GEMINI_API_KEY)
            model = genai.GenerativeModel(
                model_name="gemini-2.0-flash",
                tools=TOOL_DECLARATIONS,
                system_instruction=SYSTEM_PROMPT,
            )

            history = []
            for msg in req.messages[:-1]:
                role = "model" if msg.role == "assistant" else "user"
                history.append({"role": role, "parts": [msg.content]})

            chat_session = model.start_chat(history=history)
            response = chat_session.send_message(req.messages[-1].content)

            tool_calls_made = []
            max_iterations = 5

            for _ in range(max_iterations):
                if not response.candidates:
                    break
                parts = response.candidates[0].content.parts
                fc_parts = [p for p in parts if hasattr(p, "function_call") and p.function_call.name]
                if not fc_parts:
                    break

                tool_response_parts = []
                for part in fc_parts:
                    fc = part.function_call
                    tool_name = fc.name
                    tool_args = dict(fc.args) if fc.args else {}
                    tool_result = execute_tool(tool_name, tool_args, ctx_dict)
                    tool_calls_made.append({"tool": tool_name, "args": tool_args})
                    # Notify frontend which tool is running
                    yield f"data: {json.dumps({'type': 'tool_call', 'tool': tool_name})}\n\n"
                    tool_response_parts.append(
                        genai.protos.Part(
                            function_response=genai.protos.FunctionResponse(
                                name=tool_name,
                                response={"result": json.dumps(tool_result)},
                            )
                        )
                    )
                response = chat_session.send_message(tool_response_parts)

            # Stream the final text
            final_text = response.text or ""
            chunk_size = 4
            for i in range(0, len(final_text), chunk_size):
                chunk = final_text[i:i + chunk_size]
                yield f"data: {json.dumps({'type': 'text', 'content': chunk})}\n\n"

            yield f"data: {json.dumps({'type': 'done', 'tool_calls': tool_calls_made, 'mock': False})}\n\n"

        except Exception as exc:
            yield f"data: {json.dumps({'type': 'error', 'message': str(exc)})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


# ─── Entry point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)

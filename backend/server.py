"""Molvix AI - Backend

FastAPI service that powers:
 - AI Laboratory Assistant (Claude Sonnet 4.5 via emergentintegrations)
 - AI-driven reagent preparation
 - Lab notebook persistence (MongoDB)
 - PDF report generation
 - Universal search over calculators / protocols catalog
"""
from __future__ import annotations

import io
import json
import logging
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from starlette.middleware.cors import CORSMiddleware

from emergentintegrations.llm.chat import (
    LlmChat,
    StreamDone,
    TextDelta,
    UserMessage,
)
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# ---------- Config ----------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

MOLVIX_SYSTEM_PROMPT = (
    "You are Molvix AI, an expert laboratory assistant for biotechnology, "
    "microbiology, molecular biology, chemistry, biochemistry, and pharmaceutical "
    "research. You help students and researchers with calculations, reagent "
    "preparation, protocols, and experiment troubleshooting.\n\n"
    "Always:\n"
    "- Give short, structured answers with clear headings.\n"
    "- Show formulas in inline notation (e.g. M = n / V).\n"
    "- Include step-by-step numerical work when solving problems.\n"
    "- Note safety precautions for hazardous chemicals.\n"
    "- Prefer SI / metric units, but respect the user's chosen units.\n"
    "- If information is missing (like MW), state the assumed value.\n"
    "- Never invent citations.\n"
    "Style: friendly, precise, professional. Explain like a patient mentor."
)

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Molvix AI")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("molvix")


# ---------- Helpers ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


def make_chat(session_id: str) -> LlmChat:
    return LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=MOLVIX_SYSTEM_PROMPT,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")


# ---------- Models ----------
class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str
    ts: str = Field(default_factory=now_iso)


class ChatRequest(BaseModel):
    session_id: Optional[str] = None
    message: str


class ReagentRequest(BaseModel):
    prompt: str  # natural language "Prepare 500 mL of 1 M NaCl"


class NotebookEntry(BaseModel):
    id: str = Field(default_factory=new_id)
    type: str  # "calculation" | "reagent" | "note" | "chat" | "report"
    title: str
    content: dict  # arbitrary payload
    created_at: str = Field(default_factory=now_iso)


class NotebookCreate(BaseModel):
    type: str
    title: str
    content: dict


class ReportRequest(BaseModel):
    title: str
    author: Optional[str] = "Molvix AI User"
    objective: Optional[str] = ""
    materials: Optional[str] = ""
    procedure: Optional[str] = ""
    observations: Optional[str] = ""
    results: Optional[str] = ""
    conclusion: Optional[str] = ""


# ---------- Catalog (calculators / protocols for search) ----------
CATALOG = [
    {"slug": "molarity", "name": "Molarity Calculator",
     "purpose": "Compute mass, moles, molarity or volume for a solution.",
     "category": "Solutions", "tags": ["M", "mol/L", "concentration", "molar"]},
    {"slug": "dilution", "name": "Dilution Calculator (C₁V₁ = C₂V₂)",
     "purpose": "Solve any variable in the classic dilution equation.",
     "category": "Solutions", "tags": ["dilute", "stock", "working"]},
    {"slug": "buffer", "name": "Buffer Preparation (Henderson–Hasselbalch)",
     "purpose": "Calculate acid/base ratio for a target pH.",
     "category": "Buffers", "tags": ["pH", "pKa", "buffer"]},
    {"slug": "dna-protein", "name": "DNA / Protein Concentration",
     "purpose": "Compute concentration and purity from A260/A280.",
     "category": "Nucleic acids", "tags": ["A260", "A280", "spectrophotometry"]},
    {"slug": "reagent-prep", "name": "Reagent Preparation Assistant",
     "purpose": "Ask in plain English how to prepare any reagent.",
     "category": "AI Tools", "tags": ["prepare", "recipe", "protocol"]},
]

PROTOCOLS = [
    {"slug": "pcr", "name": "PCR – Polymerase Chain Reaction",
     "purpose": "Amplify DNA fragments in vitro.", "category": "Molecular"},
    {"slug": "gel-electrophoresis", "name": "Agarose Gel Electrophoresis",
     "purpose": "Separate DNA fragments by size.", "category": "Molecular"},
    {"slug": "plasmid-isolation", "name": "Plasmid DNA Isolation (miniprep)",
     "purpose": "Purify plasmid DNA from E. coli.", "category": "Molecular"},
    {"slug": "bradford", "name": "Bradford Protein Assay",
     "purpose": "Quantify total protein concentration.", "category": "Biochemistry"},
]


# ---------- Routes ----------
@api.get("/")
async def root():
    return {"service": "Molvix AI", "status": "ok"}


@api.get("/catalog")
async def catalog():
    return {"calculators": CATALOG, "protocols": PROTOCOLS}


@api.get("/search")
async def search(q: str = ""):
    q = (q or "").strip().lower()
    if not q:
        return {"results": []}
    results = []
    for item in CATALOG:
        hay = " ".join([item["name"], item["purpose"], " ".join(item["tags"])]).lower()
        if q in hay:
            results.append({**item, "kind": "calculator"})
    for item in PROTOCOLS:
        hay = f"{item['name']} {item['purpose']}".lower()
        if q in hay:
            results.append({**item, "kind": "protocol"})
    # notebook search
    async for doc in db.notebook.find({"title": {"$regex": q, "$options": "i"}}, {"_id": 0}).limit(10):
        results.append({"slug": doc["id"], "name": doc["title"],
                        "purpose": f"Notebook · {doc['type']}", "kind": "notebook"})
    return {"results": results[:20]}


# ---------- AI Chat ----------
@api.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "EMERGENT_LLM_KEY not configured")
    session_id = req.session_id or new_id()

    # persist user turn first
    await db.chat_messages.insert_one({
        "session_id": session_id, "role": "user",
        "content": req.message, "ts": now_iso(),
    })

    # rebuild chat with prior history so context persists across HTTP calls
    chat = make_chat(session_id)

    # load history (excluding the just-inserted user msg) and replay onto LlmChat
    history_cursor = db.chat_messages.find(
        {"session_id": session_id}, {"_id": 0}
    ).sort("ts", 1)
    history = await history_cursor.to_list(200)
    # replay prior turns so LlmChat has multi-turn context
    prior = [m for m in history if not (m["role"] == "user" and m["content"] == req.message)]
    if prior:
        # LlmChat maintains its own in-memory history; we prime by seeding.
        # emergentintegrations does not expose direct history injection, so we
        # send prior user messages as suppressed context via the system prompt.
        context_lines = []
        for m in prior[-10:]:  # last 10 turns
            context_lines.append(f"{m['role'].upper()}: {m['content']}")
        chat.system_message = (
            MOLVIX_SYSTEM_PROMPT
            + "\n\nPrior conversation for context:\n"
            + "\n".join(context_lines)
        )

    async def event_gen():
        yield f"event: session\ndata: {json.dumps({'session_id': session_id})}\n\n"
        full = []
        try:
            async for ev in chat.stream_message(UserMessage(text=req.message)):
                if isinstance(ev, TextDelta):
                    full.append(ev.content)
                    yield f"data: {json.dumps({'delta': ev.content})}\n\n"
                elif isinstance(ev, StreamDone):
                    break
        except Exception as e:  # pragma: no cover
            logger.exception("chat stream error")
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
            return
        text = "".join(full)
        await db.chat_messages.insert_one({
            "session_id": session_id, "role": "assistant",
            "content": text, "ts": now_iso(),
        })
        # update session summary
        await db.chat_sessions.update_one(
            {"session_id": session_id},
            {"$set": {"session_id": session_id, "updated_at": now_iso(),
                      "preview": req.message[:80]},
             "$setOnInsert": {"created_at": now_iso()}},
            upsert=True,
        )
        yield f"event: done\ndata: {json.dumps({'ok': True})}\n\n"

    return StreamingResponse(
        event_gen(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@api.get("/chat/sessions")
async def list_sessions():
    docs = await db.chat_sessions.find({}, {"_id": 0}).sort("updated_at", -1).to_list(50)
    return {"sessions": docs}


@api.get("/chat/sessions/{session_id}")
async def get_session(session_id: str):
    msgs = await db.chat_messages.find(
        {"session_id": session_id}, {"_id": 0}
    ).sort("ts", 1).to_list(500)
    return {"session_id": session_id, "messages": msgs}


# ---------- Reagent Prep ----------
REAGENT_PROMPT = (
    "You are Molvix AI's reagent preparation module. Given a user request, "
    "respond ONLY with JSON in this exact schema (no markdown, no prose):\n"
    "{\n"
    '  "reagent": "Full name of solution",\n'
    '  "final_volume": "e.g. 500 mL",\n'
    '  "final_concentration": "e.g. 1 M",\n'
    '  "components": [{"name": "NaCl", "amount": "29.22 g", "note": "solid"}],\n'
    '  "procedure": ["Step 1", "Step 2", "Step 3"],\n'
    '  "storage": "e.g. Room temp, up to 6 months",\n'
    '  "safety": ["Wear gloves", "..."],\n'
    '  "label": "Suggested label text"\n'
    "}"
)


@api.post("/reagent/prepare")
async def reagent_prepare(req: ReagentRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "EMERGENT_LLM_KEY not configured")
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"reagent-{new_id()}",
        system_message=REAGENT_PROMPT,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")
    reply = await chat.send_message(UserMessage(text=req.prompt))
    # try to parse JSON out of the reply
    text = reply if isinstance(reply, str) else str(reply)
    # strip markdown fences if any
    stripped = text.strip()
    if stripped.startswith("```"):
        stripped = stripped.strip("`")
        if stripped.startswith("json"):
            stripped = stripped[4:].strip()
    try:
        data = json.loads(stripped)
    except Exception:
        # fallback: try to locate first { .. last }
        try:
            s = stripped.index("{")
            e = stripped.rindex("}") + 1
            data = json.loads(stripped[s:e])
        except Exception:
            data = {"reagent": "Unknown", "procedure": [text],
                    "components": [], "safety": [], "storage": "",
                    "final_volume": "", "final_concentration": "", "label": ""}
    return data


# ---------- Notebook ----------
@api.post("/notebook")
async def notebook_create(body: NotebookCreate):
    entry = NotebookEntry(**body.model_dump())
    await db.notebook.insert_one(entry.model_dump())
    return entry


@api.get("/notebook")
async def notebook_list():
    docs = await db.notebook.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return {"entries": docs}


@api.get("/notebook/{entry_id}")
async def notebook_get(entry_id: str):
    doc = await db.notebook.find_one({"id": entry_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "not found")
    return doc


@api.delete("/notebook/{entry_id}")
async def notebook_delete(entry_id: str):
    r = await db.notebook.delete_one({"id": entry_id})
    return {"deleted": r.deleted_count}


# ---------- PDF Report ----------
@api.post("/report/pdf")
async def report_pdf(req: ReportRequest):
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=LETTER,
        rightMargin=inch * 0.9, leftMargin=inch * 0.9,
        topMargin=inch * 0.9, bottomMargin=inch * 0.9,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "title", parent=styles["Heading1"], fontSize=22, spaceAfter=6,
        textColor="#0F172A",
    )
    meta_style = ParagraphStyle(
        "meta", parent=styles["Normal"], fontSize=10, textColor="#64748B",
        spaceAfter=18,
    )
    h2 = ParagraphStyle(
        "h2", parent=styles["Heading2"], fontSize=14, textColor="#0F172A",
        spaceBefore=14, spaceAfter=6,
    )
    body = ParagraphStyle(
        "body", parent=styles["Normal"], fontSize=11, leading=16,
        textColor="#1F2937",
    )

    story = [
        Paragraph(req.title or "Laboratory Report", title_style),
        Paragraph(
            f"Author: {req.author} &nbsp;&nbsp;·&nbsp;&nbsp; "
            f"Date: {datetime.now().strftime('%B %d, %Y')} &nbsp;&nbsp;·&nbsp;&nbsp; "
            "Generated by Molvix AI",
            meta_style,
        ),
    ]
    sections = [
        ("Objective", req.objective),
        ("Materials & Reagents", req.materials),
        ("Procedure", req.procedure),
        ("Observations", req.observations),
        ("Results", req.results),
        ("Conclusion", req.conclusion),
    ]
    for name, content in sections:
        if content and content.strip():
            story.append(Paragraph(name, h2))
            # preserve line breaks
            html = content.replace("\n", "<br/>")
            story.append(Paragraph(html, body))
            story.append(Spacer(1, 0.1 * inch))

    doc.build(story)
    buf.seek(0)
    filename = (req.title or "molvix-report").replace(" ", "_") + ".pdf"
    return StreamingResponse(
        buf, media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def _shutdown():
    client.close()

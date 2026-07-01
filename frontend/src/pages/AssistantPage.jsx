import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { streamChat, api } from "@/lib/api";
import { Send, Sparkles, Loader2, MessageSquarePlus } from "lucide-react";

const SUGGESTIONS = [
  "Prepare 1 L of 1× TAE buffer from 50× stock.",
  "Why do my PCR bands look smeared on a 1% agarose gel?",
  "Explain the theory behind Bradford protein assay.",
  "Convert 3 mg/mL BSA to molarity (MW = 66,000 g/mol).",
];

export default function AssistantPage() {
  const loc = useLocation();
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState(null);
  const [sessions, setSessions] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    api.sessions().then((d) => setSessions(d.sessions || [])).catch(() => {});
  }, []);

  const sendRaw = useCallback(
    async (text) => {
      if (!text || !text.trim() || busy) return;
      setMsgs((m) => [...m, { role: "user", content: text }, { role: "assistant", content: "" }]);
      setBusy(true);
      await streamChat({
        sessionId: session,
        message: text,
        onSession: (id) => setSession(id),
        onDelta: (d) => {
          setMsgs((m) => {
            const c = [...m];
            c[c.length - 1] = { role: "assistant", content: (c[c.length - 1].content || "") + d };
            return c;
          });
        },
        onDone: () => setBusy(false),
        onError: () => {
          setBusy(false);
          setMsgs((m) => {
            const c = [...m];
            c[c.length - 1] = { role: "assistant", content: "Error contacting the AI. Please try again." };
            return c;
          });
        },
      });
    },
    [busy, session]
  );

  const lastHandledQuery = useRef(null);
  useEffect(() => {
    const params = new URLSearchParams(loc.search);
    const q = params.get("q");
    if (q && lastHandledQuery.current !== loc.search) {
      lastHandledQuery.current = loc.search;
      setInput("");
      queueMicrotask(() => sendRaw(q));
    }
  }, [loc.search, sendRaw]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  const send = async () => {
    const t = input.trim();
    setInput("");
    await sendRaw(t);
  };

  const loadSession = async (id) => {
    const d = await api.sessionMessages(id);
    setSession(id);
    setMsgs((d.messages || []).map((m) => ({ role: m.role, content: m.content })));
  };

  const newChat = () => {
    setSession(null);
    setMsgs([]);
    setInput("");
  };

  return (
    <div className="mv-container py-8" data-testid="assistant-page">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3 space-y-3">
          <button className="mv-btn-primary w-full" onClick={newChat} data-testid="assistant-new">
            <MessageSquarePlus className="w-4 h-4" /> New chat
          </button>
          <div className="mv-card p-3">
            <div className="text-xs uppercase text-slate-500 font-medium tracking-wide px-2 py-1">Recent</div>
            {sessions.length === 0 && (
              <div className="text-xs text-slate-400 px-2 py-4">No previous chats yet.</div>
            )}
            <ul className="space-y-0.5">
              {sessions.map((s) => (
                <li key={s.session_id}>
                  <button
                    onClick={() => loadSession(s.session_id)}
                    data-testid={`assistant-session-${s.session_id}`}
                    className={`w-full text-left px-2 py-2 rounded-lg text-sm truncate hover:bg-slate-50 ${
                      session === s.session_id ? "bg-slate-100 text-slate-900" : "text-slate-600"
                    }`}
                  >
                    {s.preview || "Untitled chat"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <section className="lg:col-span-9">
          <div className="mv-card overflow-hidden flex flex-col h-[calc(100vh-10rem)]">
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 grid place-items-center">
                <Sparkles className="w-4 h-4 text-indigo-500" />
              </div>
              <div>
                <div className="font-heading font-bold text-slate-900 tracking-tight">Molvix AI Assistant</div>
                <div className="text-xs text-slate-500">Claude Sonnet 4.5 · streams in real time</div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto mv-scroll p-6 space-y-4" data-testid="assistant-messages">
              {msgs.length === 0 && (
                <div className="max-w-2xl mx-auto text-center py-10">
                  <div className="text-2xl sm:text-3xl font-heading font-extrabold tracking-tight text-slate-900">
                    Ask me anything about the lab.
                  </div>
                  <p className="text-slate-500 mt-2">
                    Calculations, protocols, reagents, troubleshooting — all in plain English.
                  </p>
                  <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SUGGESTIONS.map((s, i) => (
                      <button
                        key={i}
                        data-testid={`assistant-suggestion-${i}`}
                        onClick={() => sendRaw(s)}
                        className="text-left mv-card mv-card-hover p-4 text-sm text-slate-700"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {msgs.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] whitespace-pre-wrap px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                      m.role === "user"
                        ? "bg-slate-900 text-white rounded-br-md"
                        : "bg-slate-50 text-slate-800 border border-slate-100 rounded-bl-md"
                    } ${busy && i === msgs.length - 1 && m.role === "assistant" ? "mv-caret" : ""}`}
                  >
                    {m.content || (busy && i === msgs.length - 1 ? "Thinking…" : "")}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <div className="border-t border-slate-100 p-4">
              <div className="flex items-end gap-2">
                <textarea
                  data-testid="assistant-input"
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  placeholder="Ask a lab question…  (Enter to send, Shift+Enter for newline)"
                  className="flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white transition-all max-h-40"
                />
                <button
                  data-testid="assistant-send"
                  onClick={send}
                  disabled={busy || !input.trim()}
                  className="h-11 px-4 rounded-xl bg-slate-900 text-white flex items-center gap-2 disabled:opacity-40 hover:bg-slate-800 transition-colors"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Send
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

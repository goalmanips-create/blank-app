import { useEffect, useRef, useState } from "react";
import { MessageSquare, X, Send, Sparkles, Loader2 } from "lucide-react";
import { streamChat } from "@/lib/api";
import { useLocation } from "react-router-dom";

export default function FloatingAIChat() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState(null);
  const bottomRef = useRef(null);
  const loc = useLocation();

  // Hide floating chat on dedicated assistant page
  const hidden = loc.pathname.startsWith("/assistant");

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, open]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", content: text }, { role: "assistant", content: "" }]);
    setBusy(true);
    await streamChat({
      sessionId: session,
      message: text,
      onSession: (id) => setSession(id),
      onDelta: (d) => {
        setMsgs((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: (copy[copy.length - 1].content || "") + d };
          return copy;
        });
      },
      onDone: () => setBusy(false),
      onError: () => {
        setBusy(false);
        setMsgs((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: "Sorry, I hit an error. Please try again." };
          return copy;
        });
      },
    });
  };

  if (hidden) return null;

  return (
    <>
      <button
        data-testid="ai-chat-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open Molvix AI chat"
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-slate-900 text-white shadow-xl grid place-items-center hover:scale-105 active:scale-95 transition-transform z-50"
      >
        {open ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
      </button>

      {open && (
        <div
          data-testid="ai-chat-panel"
          className="fixed bottom-24 right-6 w-[380px] max-w-[calc(100vw-2rem)] h-[540px] max-h-[calc(100vh-8rem)] mv-card overflow-hidden flex flex-col z-50 animate-in slide-in-from-bottom-4 fade-in duration-300"
        >
          <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 grid place-items-center">
              <Sparkles className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900">Ask Molvix AI</div>
              <div className="text-[11px] text-slate-500">Claude Sonnet 4.5 · Lab Assistant</div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto mv-scroll p-4 space-y-3" data-testid="ai-chat-messages">
            {msgs.length === 0 && (
              <div className="text-sm text-slate-500 space-y-2">
                <div className="font-medium text-slate-700">Hi! I can help you with:</div>
                <ul className="space-y-1 text-slate-500">
                  <li>• Molarity, dilution, buffer calculations</li>
                  <li>• Preparing reagents (“Make 500 mL of 1 M NaCl”)</li>
                  <li>• Protocol troubleshooting (PCR, gel, transformation)</li>
                </ul>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`text-sm ${m.role === "user" ? "text-right" : "text-left"}`}>
                <div
                  className={`inline-block max-w-[85%] whitespace-pre-wrap px-3.5 py-2.5 rounded-2xl ${
                    m.role === "user"
                      ? "bg-slate-900 text-white rounded-br-md"
                      : "bg-slate-50 text-slate-800 rounded-bl-md border border-slate-100"
                  } ${busy && i === msgs.length - 1 && m.role === "assistant" ? "mv-caret" : ""}`}
                >
                  {m.content || (busy && i === msgs.length - 1 ? "Thinking…" : "")}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-slate-100 p-3">
            <div className="flex items-end gap-2">
              <textarea
                data-testid="ai-chat-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="Ask a lab question…"
                rows={1}
                className="flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white transition-all max-h-32"
              />
              <button
                data-testid="ai-chat-send"
                onClick={send}
                disabled={busy || !input.trim()}
                className="h-10 w-10 rounded-xl bg-slate-900 text-white grid place-items-center disabled:opacity-40 hover:bg-slate-800 transition-colors"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

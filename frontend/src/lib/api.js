import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const http = axios.create({ baseURL: API });

export const api = {
  catalog: () => http.get("/catalog").then((r) => r.data),
  search: (q) => http.get(`/search?q=${encodeURIComponent(q)}`).then((r) => r.data),
  reagent: (prompt) => http.post("/reagent/prepare", { prompt }).then((r) => r.data),
  notebookList: () => http.get("/notebook").then((r) => r.data),
  notebookSave: (entry) => http.post("/notebook", entry).then((r) => r.data),
  notebookGet: (id) => http.get(`/notebook/${id}`).then((r) => r.data),
  notebookDelete: (id) => http.delete(`/notebook/${id}`).then((r) => r.data),
  sessions: () => http.get("/chat/sessions").then((r) => r.data),
  sessionMessages: (id) => http.get(`/chat/sessions/${id}`).then((r) => r.data),
  reportPdf: (payload) =>
    http.post("/report/pdf", payload, { responseType: "blob" }).then((r) => r.data),
};

/**
 * Stream chat via fetch + ReadableStream (SSE style).
 * onDelta(text) – called for every token chunk
 * onSession(id) – called once with the session id
 * onDone() / onError(e)
 */
export async function streamChat({ sessionId, message, onDelta, onSession, onDone, onError, signal }) {
  try {
    const res = await fetch(`${API}/chat/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId || null, message }),
      signal,
    });
    if (!res.ok || !res.body) throw new Error("stream failed");
    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() || "";
      for (const part of parts) {
        const lines = part.split("\n");
        let event = "message";
        const dataLines = [];
        for (const l of lines) {
          if (l.startsWith("event:")) event = l.slice(6).trim();
          else if (l.startsWith("data:")) dataLines.push(l.slice(5).trim());
        }
        if (!dataLines.length) continue;
        try {
          const payload = JSON.parse(dataLines.join("\n"));
          if (event === "session" && payload.session_id) onSession?.(payload.session_id);
          else if (event === "done") onDone?.();
          else if (payload.delta) onDelta?.(payload.delta);
          else if (payload.error) onError?.(new Error(payload.error));
        } catch (err) {
          console.warn("streamChat: malformed SSE frame", err, dataLines);
        }
      }
    }
    onDone?.();
  } catch (e) {
    if (e.name !== "AbortError") onError?.(e);
  }
}

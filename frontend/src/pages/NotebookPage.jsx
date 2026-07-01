import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Trash2, FlaskConical, NotebookPen, Sparkles, MessageSquare, FileText } from "lucide-react";
import { fmt } from "@/lib/calculators";

const TYPE_ICON = {
  calculation: FlaskConical,
  reagent: Sparkles,
  note: NotebookPen,
  chat: MessageSquare,
  report: FileText,
};

export default function NotebookPage() {
  const [entries, setEntries] = useState([]);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api.notebookList();
      setEntries(d.entries || []);
      setActive((prev) => prev ?? (d.entries?.[0] ?? null));
    } catch {
      toast.error("Could not load notebook");
    } finally {
      setLoading(false);
    }
  }, []);

  const del = async (id) => {
    await api.notebookDelete(id);
    toast.success("Deleted");
    if (active?.id === id) setActive(null);
    load();
  };

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="mv-container py-10" data-testid="notebook-page">
      <div className="flex items-end justify-between mb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Notebook</h1>
          <p className="text-slate-500 mt-1">All your saved calculations, recipes and notes.</p>
        </div>
        <div className="text-sm text-slate-500">{entries.length} entries</div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-4">
          <div className="mv-card overflow-hidden">
            {loading ? (
              <div className="p-6 text-sm text-slate-500">Loading…</div>
            ) : entries.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                <NotebookPen className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                No entries yet. Save calculations or reagent recipes to see them here.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {entries.map((e) => {
                  const Icon = TYPE_ICON[e.type] || NotebookPen;
                  return (
                    <li
                      key={e.id}
                      onClick={() => setActive(e)}
                      data-testid={`notebook-item-${e.id}`}
                      className={`px-4 py-3 flex items-start gap-3 cursor-pointer hover:bg-slate-50 ${
                        active?.id === e.id ? "bg-slate-50" : ""
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-100 grid place-items-center shrink-0">
                        <Icon className="w-4 h-4 text-slate-500" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-slate-900 truncate">{e.title}</div>
                        <div className="text-[11px] text-slate-500 capitalize">{e.type} · {new Date(e.created_at).toLocaleString()}</div>
                      </div>
                      <button
                        onClick={(ev) => {
                          ev.stopPropagation();
                          del(e.id);
                        }}
                        data-testid={`notebook-delete-${e.id}`}
                        className="text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        <section className="lg:col-span-8">
          {active ? (
            <div className="mv-card p-6" data-testid="notebook-detail">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="mv-chip capitalize">{active.type}</span>
                <span>{new Date(active.created_at).toLocaleString()}</span>
              </div>
              <h2 className="text-2xl font-heading font-bold tracking-tight text-slate-900 mt-3">
                {active.title}
              </h2>
              <div className="mt-6 space-y-3">
                {renderContent(active)}
              </div>
            </div>
          ) : (
            <div className="mv-card p-10 text-center text-slate-500 text-sm">
              Select an entry to view details.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function renderContent(e) {
  const c = e.content || {};
  if (e.type === "calculation") {
    return (
      <>
        {c.steps?.length ? (
          <ol className="space-y-1.5">
            {c.steps.map((s, i) => (
              <li key={i} className="mv-formula">{s}</li>
            ))}
          </ol>
        ) : null}
        <div className="mv-formula text-slate-900">
          Result: <span className="font-bold">{fmt(c.result)}</span>
        </div>
      </>
    );
  }
  if (e.type === "reagent") {
    return (
      <div className="space-y-4 text-sm text-slate-700">
        <div><span className="font-semibold text-slate-900">Volume:</span> {c.final_volume} · <span className="font-semibold text-slate-900">Concentration:</span> {c.final_concentration}</div>
        {c.components?.length ? (
          <div>
            <div className="font-semibold text-slate-900 mb-1">Components</div>
            <ul className="list-disc pl-5 space-y-0.5">
              {c.components.map((x, i) => (<li key={i}>{x.amount} of {x.name} {x.note ? `(${x.note})` : ""}</li>))}
            </ul>
          </div>
        ) : null}
        {c.procedure?.length ? (
          <div>
            <div className="font-semibold text-slate-900 mb-1">Procedure</div>
            <ol className="list-decimal pl-5 space-y-0.5">{c.procedure.map((p, i) => (<li key={i}>{p}</li>))}</ol>
          </div>
        ) : null}
        {c.safety?.length ? (
          <div className="mv-formula">
            <span className="font-semibold">Safety:</span> {c.safety.join(" · ")}
          </div>
        ) : null}
      </div>
    );
  }
  return (
    <pre className="mono text-xs text-slate-700 bg-slate-50 rounded-xl p-4 overflow-auto">
      {JSON.stringify(c, null, 2)}
    </pre>
  );
}

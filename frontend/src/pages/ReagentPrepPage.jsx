import { useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Sparkles, Loader2, Save } from "lucide-react";

const EXAMPLES = [
  "Prepare 500 mL of 1 M NaCl.",
  "Make 100 mL of 1X PBS from 10X stock.",
  "Prepare 250 mL of 70% ethanol from 100% ethanol.",
  "Prepare 1 L of LB medium.",
];

export default function ReagentPrepPage() {
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [recipe, setRecipe] = useState(null);

  const run = async (text) => {
    const t = (text || prompt).trim();
    if (!t) return;
    setBusy(true);
    setRecipe(null);
    try {
      const data = await api.reagent(t);
      setRecipe(data);
    } catch {
      toast.error("AI is having trouble. Please retry.");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!recipe) return;
    try {
      await api.notebookSave({
        type: "reagent",
        title: `${recipe.reagent || "Reagent"} — ${recipe.final_volume || ""} ${recipe.final_concentration || ""}`.trim(),
        content: recipe,
      });
      toast.success("Saved to notebook");
    } catch {
      toast.error("Failed to save");
    }
  };

  return (
    <div className="mv-container py-10" data-testid="reagent-prep-page">
      <div className="max-w-3xl">
        <div className="mv-chip mb-3"><Sparkles className="w-3.5 h-3.5 text-indigo-500" /> AI Reagent Prep</div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
          Type it. Prepare it.
        </h1>
        <p className="text-slate-600 mt-2">
          Describe what you need in plain English. Molvix AI writes the recipe, safety notes and label.
        </p>
      </div>

      <div className="mt-8 mv-ai-surface p-6">
        <textarea
          data-testid="reagent-input"
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. Prepare 500 mL of 1 M NaCl in water."
          className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
        />
        <div className="flex flex-wrap gap-2 mt-3">
          {EXAMPLES.map((e, i) => (
            <button
              key={i}
              data-testid={`reagent-example-${i}`}
              onClick={() => {
                setPrompt(e);
                run(e);
              }}
              className="mv-chip hover:border-indigo-300 hover:text-indigo-600 transition-colors"
            >
              {e}
            </button>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <button
            data-testid="reagent-generate"
            disabled={busy || !prompt.trim()}
            onClick={() => run()}
            className="mv-btn-primary disabled:opacity-40"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate recipe
          </button>
        </div>
      </div>

      {recipe && (
        <div className="mt-8 mv-card p-6 space-y-6" data-testid="reagent-result">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-wide text-slate-500">Reagent</div>
              <h2 className="text-2xl font-heading font-bold tracking-tight text-slate-900">{recipe.reagent}</h2>
              <div className="text-sm text-slate-500 mt-1">
                {recipe.final_volume} · {recipe.final_concentration}
              </div>
            </div>
            <button onClick={save} className="mv-btn-ghost" data-testid="reagent-save">
              <Save className="w-4 h-4" /> Save
            </button>
          </div>

          {recipe.components?.length ? (
            <div>
              <div className="text-sm font-semibold text-slate-900 mb-2">Components</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {recipe.components.map((c) => (
                  <div key={c.name} className="mv-formula flex items-center justify-between">
                    <span>{c.name}</span>
                    <span className="font-semibold">{c.amount}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {recipe.procedure?.length ? (
            <div>
              <div className="text-sm font-semibold text-slate-900 mb-2">Procedure</div>
              <ol className="space-y-2 text-sm text-slate-700">
                {recipe.procedure.map((p, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs grid place-items-center shrink-0">{i + 1}</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {recipe.storage && (
              <div className="mv-formula">
                <span className="font-semibold">Storage:</span> {recipe.storage}
              </div>
            )}
            {recipe.label && (
              <div className="mv-formula">
                <span className="font-semibold">Label:</span> {recipe.label}
              </div>
            )}
          </div>

          {recipe.safety?.length ? (
            <div>
              <div className="text-sm font-semibold text-slate-900 mb-2">Safety</div>
              <ul className="text-sm text-slate-600 list-disc pl-5 space-y-1">
                {recipe.safety.map((s, i) => (<li key={i}>{s}</li>))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

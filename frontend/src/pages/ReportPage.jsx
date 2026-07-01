import { useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { FileText, Download, Loader2 } from "lucide-react";

const FIELDS = [
  { key: "title", label: "Report title", placeholder: "e.g. Restriction Digest of pBluescript" },
  { key: "author", label: "Author", placeholder: "Your name" },
  { key: "objective", label: "Objective", placeholder: "What you aimed to do", area: true },
  { key: "materials", label: "Materials & Reagents", placeholder: "List key materials", area: true },
  { key: "procedure", label: "Procedure", placeholder: "Step-by-step method", area: true },
  { key: "observations", label: "Observations", placeholder: "What you saw", area: true },
  { key: "results", label: "Results", placeholder: "Data, gel bands, values", area: true },
  { key: "conclusion", label: "Conclusion", placeholder: "Discussion, next steps", area: true },
];

export default function ReportPage() {
  const [form, setForm] = useState({
    title: "",
    author: "",
    objective: "",
    materials: "",
    procedure: "",
    observations: "",
    results: "",
    conclusion: "",
  });
  const [busy, setBusy] = useState(false);

  const upd = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const download = async () => {
    if (!form.title.trim()) {
      toast.error("Please add a title.");
      return;
    }
    setBusy(true);
    try {
      const blob = await api.reportPdf(form);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${form.title.replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      await api.notebookSave({
        type: "report",
        title: form.title,
        content: form,
      });
      toast.success("Report downloaded & saved");
    } catch {
      toast.error("Could not generate PDF");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mv-container py-10" data-testid="report-page">
      <div className="max-w-3xl">
        <div className="mv-chip mb-3"><FileText className="w-3.5 h-3.5 text-slate-500" /> Lab Report</div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">Draft a lab report</h1>
        <p className="text-slate-600 mt-2">Fill in what you have — export a clean PDF in one click.</p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 mv-card p-6 space-y-5">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">{f.label}</label>
              {f.area ? (
                <textarea
                  data-testid={`report-field-${f.key}`}
                  rows={4}
                  value={form[f.key]}
                  onChange={(e) => upd(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  className="mv-input mt-1.5 resize-y"
                />
              ) : (
                <input
                  data-testid={`report-field-${f.key}`}
                  value={form[f.key]}
                  onChange={(e) => upd(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  className="mv-input mt-1.5"
                />
              )}
            </div>
          ))}
        </div>

        <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="mv-card p-6">
            <div className="text-sm text-slate-600">
              Molvix AI will format your report with clean typography and save a copy in your notebook.
            </div>
            <button
              data-testid="report-download"
              onClick={download}
              disabled={busy}
              className="mv-btn-primary w-full mt-4 disabled:opacity-40"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Download PDF
            </button>
          </div>
          <div className="mv-ai-surface p-5 text-sm text-slate-700">
            <div className="font-semibold text-slate-900 mb-1">Tip</div>
            Not sure what to write? Ask the AI assistant to draft an “observations” or “conclusion” for you.
          </div>
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from "react";
import { fmt } from "@/lib/calculators";
import { ResultCard } from "@/components/calculators/MolarityCalc";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useNavigate } from "react-router-dom";

const OPTS = [
  { key: "C1", label: "C₁ (stock)" },
  { key: "V1", label: "V₁ (stock)" },
  { key: "C2", label: "C₂ (final)" },
  { key: "V2", label: "V₂ (final)" },
];

export default function DilutionCalc() {
  const [solveFor, setSolveFor] = useState("V1");
  const [C1, setC1] = useState("10");
  const [V1, setV1] = useState("");
  const [C2, setC2] = useState("1");
  const [V2, setV2] = useState("100");
  const [cUnit, setCUnit] = useState("X"); // e.g. X, M, mM, mg/mL
  const [vUnit, setVUnit] = useState("mL");
  const navigate = useNavigate();

  const { result, steps } = useMemo(() => {
    const p = (v) => parseFloat(v);
    const vals = { C1: p(C1), V1: p(V1), C2: p(C2), V2: p(V2) };
    let value = null;
    const steps = [];
    steps.push(`C₁ · V₁ = C₂ · V₂`);
    if (solveFor === "V1" && vals.C1 > 0 && vals.C2 >= 0 && vals.V2 >= 0) {
      value = (vals.C2 * vals.V2) / vals.C1;
      steps.push(`V₁ = (C₂ × V₂) / C₁ = (${vals.C2} × ${vals.V2}) / ${vals.C1} = ${fmt(value)} ${vUnit}`);
    } else if (solveFor === "V2" && vals.C2 > 0 && vals.C1 >= 0 && vals.V1 >= 0) {
      value = (vals.C1 * vals.V1) / vals.C2;
      steps.push(`V₂ = (C₁ × V₁) / C₂ = (${vals.C1} × ${vals.V1}) / ${vals.C2} = ${fmt(value)} ${vUnit}`);
    } else if (solveFor === "C1" && vals.V1 > 0 && vals.C2 >= 0 && vals.V2 >= 0) {
      value = (vals.C2 * vals.V2) / vals.V1;
      steps.push(`C₁ = (C₂ × V₂) / V₁ = (${vals.C2} × ${vals.V2}) / ${vals.V1} = ${fmt(value)} ${cUnit}`);
    } else if (solveFor === "C2" && vals.V2 > 0 && vals.C1 >= 0 && vals.V1 >= 0) {
      value = (vals.C1 * vals.V1) / vals.V2;
      steps.push(`C₂ = (C₁ × V₁) / V₂ = (${vals.C1} × ${vals.V1}) / ${vals.V2} = ${fmt(value)} ${cUnit}`);
    }
    return { result: value, steps };
  }, [solveFor, C1, V1, C2, V2, cUnit, vUnit]);

  const unit = solveFor.startsWith("C") ? cUnit : vUnit;

  const setters = { C1: setC1, V1: setV1, C2: setC2, V2: setV2 };
  const values = { C1, V1, C2, V2 };

  const saveToNotebook = async () => {
    try {
      await api.notebookSave({
        type: "calculation",
        title: `Dilution — solve ${solveFor}`,
        content: { solveFor, C1, V1, C2, V2, cUnit, vUnit, result, steps },
      });
      toast.success("Saved to notebook");
    } catch {
      toast.error("Failed to save");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-4">
        <div className="mv-card p-6 space-y-5">
          <div>
            <label className="text-sm font-medium text-slate-700">Solve for</label>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {OPTS.map((o) => (
                <button
                  key={o.key}
                  data-testid={`dilution-solve-${o.key}`}
                  onClick={() => setSolveFor(o.key)}
                  className={`rounded-xl px-3 py-2 text-sm font-medium border transition-colors ${
                    solveFor === o.key
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {OPTS.filter((o) => o.key !== solveFor).map((o) => (
              <div key={o.key}>
                <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">{o.label}</label>
                <input
                  data-testid={`dilution-${o.key}`}
                  type="number"
                  value={values[o.key]}
                  onChange={(e) => setters[o.key](e.target.value)}
                  className="mv-input mt-1.5 mono"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Concentration unit</label>
              <input
                data-testid="dilution-cunit"
                value={cUnit}
                onChange={(e) => setCUnit(e.target.value)}
                className="mv-input mt-1.5 mono"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Volume unit</label>
              <input
                data-testid="dilution-vunit"
                value={vUnit}
                onChange={(e) => setVUnit(e.target.value)}
                className="mv-input mt-1.5 mono"
              />
            </div>
          </div>
        </div>

        <div className="mv-card p-6">
          <div className="text-sm font-semibold text-slate-900 mb-2">Step-by-step</div>
          <ol className="space-y-1.5 text-sm text-slate-700">
            {steps.map((s, i) => (
              <li key={i} className="mv-formula">{s}</li>
            ))}
          </ol>
          <div className="mt-6">
            <div className="text-sm font-semibold text-slate-900 mb-2">Worked example</div>
            <p className="text-sm text-slate-600">
              Prepare 100 mL of 1× PBS from 10× stock: V₁ = (1 × 100) / 10 =
              <span className="mono"> 10 mL</span>. Add 10 mL of 10× PBS to 90 mL water.
            </p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <ResultCard
          label={OPTS.find((o) => o.key === solveFor).label}
          value={result}
          unit={unit}
          onSave={saveToNotebook}
          onAsk={() =>
            navigate(
              `/assistant?q=${encodeURIComponent(
                `How do I dilute ${C1} ${cUnit} stock to ${C2} ${cUnit} in ${V2} ${vUnit}?`
              )}`
            )
          }
          testId="dilution-result"
        />
      </div>
    </div>
  );
}

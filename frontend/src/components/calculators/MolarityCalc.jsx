import { useMemo, useState } from "react";
import { fmt } from "@/lib/calculators";
import { toast } from "sonner";
import { Save, MessageSquarePlus } from "lucide-react";
import { api } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import Term from "@/components/Term";

/**
 * Molarity: M = n / V. n = mass / MW.
 * User picks which variable to solve for; the rest are inputs.
 */
const SOLVE_OPTIONS = [
  { key: "mass", label: "Mass (g)" },
  { key: "molarity", label: "Molarity (M)" },
  { key: "volume", label: "Volume (L)" },
];

export default function MolarityCalc() {
  const [solveFor, setSolveFor] = useState("mass");
  const [mw, setMw] = useState("58.44"); // NaCl default
  const [molarity, setMolarity] = useState("1");
  const [volume, setVolume] = useState("0.5");
  const [mass, setMass] = useState("");
  const navigate = useNavigate();

  const { result, steps } = useMemo(() => {
    const MW = parseFloat(mw);
    const M = parseFloat(molarity);
    const V = parseFloat(volume);
    const m = parseFloat(mass);
    let value = null;
    const steps = [];
    if (solveFor === "mass" && MW > 0 && M >= 0 && V >= 0) {
      // mass = M * V * MW
      value = M * V * MW;
      steps.push(`mass = M × V × MW`);
      steps.push(`mass = ${M} × ${V} × ${MW} = ${fmt(value)} g`);
    } else if (solveFor === "molarity" && MW > 0 && m >= 0 && V > 0) {
      value = m / (MW * V);
      steps.push(`M = mass / (MW × V)`);
      steps.push(`M = ${m} / (${MW} × ${V}) = ${fmt(value)} mol/L`);
    } else if (solveFor === "volume" && MW > 0 && m >= 0 && M > 0) {
      value = m / (M * MW);
      steps.push(`V = mass / (M × MW)`);
      steps.push(`V = ${m} / (${M} × ${MW}) = ${fmt(value)} L`);
    }
    return { result: value, steps };
  }, [solveFor, mw, molarity, volume, mass]);

  const saveToNotebook = async () => {
    try {
      await api.notebookSave({
        type: "calculation",
        title: `Molarity — solve ${solveFor}`,
        content: { solveFor, mw, molarity, volume, mass, result, steps },
      });
      toast.success("Saved to notebook");
    } catch {
      toast.error("Failed to save");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-4">
        <div className="mv-card p-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700">Solve for</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {SOLVE_OPTIONS.map((o) => (
                <button
                  key={o.key}
                  data-testid={`molarity-solve-${o.key}`}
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
            <Field label="Molecular Weight (g/mol)" value={mw} onChange={setMw} testId="molarity-mw" />
            {solveFor !== "molarity" && (
              <Field label="Target Molarity (mol/L)" value={molarity} onChange={setMolarity} testId="molarity-M" />
            )}
            {solveFor !== "volume" && (
              <Field label="Volume (L)" value={volume} onChange={setVolume} testId="molarity-V" />
            )}
            {solveFor !== "mass" && (
              <Field label="Mass (g)" value={mass} onChange={setMass} testId="molarity-mass" />
            )}
          </div>
        </div>

        <div className="mv-card p-6">
          <div className="text-sm font-semibold text-slate-900 mb-2">Step-by-step</div>
          <ol className="space-y-1.5 text-sm text-slate-700">
            <li className="mv-formula">M = n / V   |   n = mass / MW</li>
            {steps.map((s, i) => (
              <li key={i} className="mv-formula">{s}</li>
            ))}
          </ol>
          <div className="mt-6">
            <div className="text-sm font-semibold text-slate-900 mb-2">Worked example</div>
            <p className="text-sm text-slate-600">
              Prepare 500 mL of 1 <Term id="molarity">M</Term> NaCl (<Term id="mw">MW</Term> = 58.44 g/mol):
              <Term id="moles"> moles</Term> = 1 × 0.5 = 0.5 mol; mass = 0.5 × 58.44 =
              <span className="mono"> 29.22 g</span>. Dissolve in ~450 mL water, then top up to 500 mL.
            </p>
          </div>
          <div className="mt-6">
            <div className="text-sm font-semibold text-slate-900 mb-2">Common mistakes</div>
            <ul className="text-sm text-slate-600 list-disc pl-5 space-y-1">
              <li>Using mL instead of L for volume.</li>
              <li>Confusing molar mass (g/mol) with mass (g).</li>
              <li>Adding solute to final volume before dissolving (top up after).</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <ResultCard
          label={SOLVE_OPTIONS.find((o) => o.key === solveFor).label}
          value={result}
          unit={solveFor === "molarity" ? "mol/L" : solveFor === "mass" ? "g" : "L"}
          onSave={saveToNotebook}
          onAsk={() =>
            navigate(
              `/assistant?q=${encodeURIComponent(
                `Explain how to prepare ${volume} L of ${molarity} M solution with MW ${mw}.`
              )}`
            )
          }
          testId="molarity-result"
        />
      </div>
    </div>
  );
}

function Field({ label, value, onChange, testId }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</label>
      <input
        data-testid={testId}
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mv-input mt-1.5 mono"
      />
    </div>
  );
}

export function ResultCard({ label, value, unit, onSave, onAsk, testId }) {
  return (
    <div className="mv-card p-6" data-testid={testId}>
      <div className="text-xs uppercase tracking-wide font-medium text-slate-500">{label}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <div className="mono text-4xl font-extrabold tracking-tight text-slate-900" data-testid={`${testId}-value`}>
          {fmt(value)}
        </div>
        <div className="text-slate-500 text-sm mono">{unit}</div>
      </div>
      <div className="mt-6 flex gap-2">
        <button onClick={onSave} className="mv-btn-ghost flex-1" data-testid={`${testId}-save`}>
          <Save className="w-4 h-4" /> Save
        </button>
        <button onClick={onAsk} className="mv-btn-primary flex-1" data-testid={`${testId}-ask`}>
          <MessageSquarePlus className="w-4 h-4" /> Ask AI
        </button>
      </div>
    </div>
  );
}

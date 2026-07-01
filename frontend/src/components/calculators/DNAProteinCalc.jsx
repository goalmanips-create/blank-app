import { useMemo, useState } from "react";
import { fmt } from "@/lib/calculators";
import { ResultCard } from "@/components/calculators/MolarityCalc";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import Term from "@/components/Term";

const FACTORS = [
  { label: "dsDNA (50)", v: 50 },
  { label: "ssDNA (33)", v: 33 },
  { label: "RNA (40)", v: 40 },
];

export default function DNAProteinCalc() {
  const [a260, setA260] = useState("0.85");
  const [a280, setA280] = useState("0.45");
  const [dilution, setDilution] = useState("50");
  const [factor, setFactor] = useState(50);
  const [pathCm, setPathCm] = useState("1");
  const navigate = useNavigate();

  const { concUgMl, concNgUl, purity, protein, steps } = useMemo(() => {
    const A260 = parseFloat(a260);
    const A280 = parseFloat(a280);
    const d = parseFloat(dilution) || 1;
    const L = parseFloat(pathCm) || 1;
    if (!isFinite(A260)) return { concUgMl: null, concNgUl: null, purity: null, protein: null, steps: [] };
    const concUgMl = A260 * factor * d / L;
    const concNgUl = concUgMl; // 1 µg/mL = 1 ng/µL
    const purity = isFinite(A280) && A280 > 0 ? A260 / A280 : null;
    // Warburg-Christian protein estimate (mg/mL) ≈ 1.55×A280 − 0.76×A260
    const protein = isFinite(A280) ? Math.max(0, 1.55 * A280 - 0.76 * A260) : null;
    return {
      concUgMl,
      concNgUl,
      purity,
      protein,
      steps: [
        `Concentration = A260 × factor × dilution / path_length`,
        `= ${A260} × ${factor} × ${d} / ${L} = ${fmt(concUgMl)} µg/mL`,
        `Purity A260/A280 = ${fmt(A260)} / ${fmt(A280)} = ${fmt(purity)}`,
        `Protein (Warburg) = 1.55·A280 − 0.76·A260 = ${fmt(protein)} mg/mL`,
      ],
    };
  }, [a260, a280, dilution, factor, pathCm]);

  const saveToNotebook = async () => {
    try {
      await api.notebookSave({
        type: "calculation",
        title: `A260 = ${a260} → ${fmt(concUgMl)} µg/mL`,
        content: { a260, a280, dilution, factor, pathCm, concUgMl, purity, protein, steps },
      });
      toast.success("Saved to notebook");
    } catch {
      toast.error("Failed to save");
    }
  };

  const goodPurity = purity !== null && purity >= 1.8 && purity <= 2.0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-4">
        <div className="mv-card p-6 space-y-5">
          <div>
            <label className="text-sm font-medium text-slate-700">Sample type</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {FACTORS.map((f) => (
                <button
                  key={f.v}
                  data-testid={`dnaprot-type-${f.v}`}
                  onClick={() => setFactor(f.v)}
                  className={`rounded-xl px-3 py-2 text-sm font-medium border transition-colors ${
                    factor === f.v
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <F label={<Term id="a260">A260</Term>} v={a260} on={setA260} testId="dnaprot-a260" />
            <F label={<Term id="a280">A280</Term>} v={a280} on={setA280} testId="dnaprot-a280" />
            <F label="Dilution factor" v={dilution} on={setDilution} testId="dnaprot-dilution" />
            <F label="Path length (cm)" v={pathCm} on={setPathCm} testId="dnaprot-path" />
          </div>
        </div>

        <div className="mv-card p-6">
          <div className="text-sm font-semibold text-slate-900 mb-2">Step-by-step</div>
          <ol className="space-y-1.5 text-sm text-slate-700">
            {steps.map((s, i) => (
              <li key={i} className="mv-formula">{s}</li>
            ))}
          </ol>
          <div className="mt-6 text-sm text-slate-600">
            <div className="font-semibold text-slate-900 mb-1">Purity guide</div>
            <ul className="list-disc pl-5 space-y-1">
              <li>A260/A280 <span className="mono">1.8 – 2.0</span> → pure DNA/RNA</li>
              <li><span className="mono">&lt; 1.8</span> → protein or phenol contamination</li>
              <li><span className="mono">&gt; 2.0</span> → possible RNA contamination (for DNA)</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
        <ResultCard
          label="Concentration"
          value={concUgMl}
          unit="µg/mL"
          onSave={saveToNotebook}
          onAsk={() =>
            navigate(
              `/assistant?q=${encodeURIComponent(
                `My A260 is ${a260}, A280 is ${a280}. Interpret my sample quality and suggest next steps.`
              )}`
            )
          }
          testId="dnaprot-result"
        />
        <div className="mv-card p-6">
          <div className="text-xs uppercase tracking-wide font-medium text-slate-500">A260 / A280 purity</div>
          <div className="mono text-2xl font-bold text-slate-900 mt-1 flex items-center gap-2" data-testid="dnaprot-purity">
            {fmt(purity, 3)}
            {purity !== null && (
              <span
                className={`text-[10px] rounded-full px-2 py-0.5 ${
                  goodPurity ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                }`}
              >
                {goodPurity ? "Pure" : "Check"}
              </span>
            )}
          </div>
          <div className="mt-4 text-xs text-slate-500 mono">
            Protein (Warburg): {fmt(protein)} mg/mL
          </div>
        </div>
      </div>
    </div>
  );
}

function F({ label, v, on, testId }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</label>
      <input
        data-testid={testId}
        type="number"
        step="any"
        value={v}
        onChange={(e) => on(e.target.value)}
        className="mv-input mt-1.5 mono"
      />
    </div>
  );
}

import { useMemo, useState } from "react";
import { fmt } from "@/lib/calculators";
import { ResultCard } from "@/components/calculators/MolarityCalc";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import Term from "@/components/Term";

/**
 * Henderson-Hasselbalch:
 *   pH = pKa + log10([A-]/[HA])
 * Given target pH, pKa and total buffer conc → compute [A-] and [HA].
 * ratio r = 10^(pH-pKa) => [A-]/[HA] = r
 *   [A-] = C_total * r/(1+r);  [HA] = C_total * 1/(1+r)
 */
export default function BufferCalc() {
  const [pH, setPH] = useState("7.4");
  const [pKa, setPKa] = useState("7.2"); // phosphate
  const [total, setTotal] = useState("0.1"); // mol/L
  const [volume, setVolume] = useState("0.5"); // L
  const navigate = useNavigate();

  const { A, HA, ratio, molA, molHA, steps } = useMemo(() => {
    const p = parseFloat(pH);
    const k = parseFloat(pKa);
    const C = parseFloat(total);
    const V = parseFloat(volume);
    if (!isFinite(p) || !isFinite(k) || !(C > 0) || !(V >= 0)) {
      return { A: null, HA: null, ratio: null, molA: null, molHA: null, steps: [] };
    }
    const r = Math.pow(10, p - k);
    const A = (C * r) / (1 + r);
    const HA = C / (1 + r);
    return {
      A,
      HA,
      ratio: r,
      molA: A * V,
      molHA: HA * V,
      steps: [
        `pH = pKa + log([A⁻]/[HA])`,
        `ratio = 10^(pH − pKa) = 10^(${p} − ${k}) = ${fmt(r)}`,
        `[A⁻] = C × r/(1+r) = ${fmt(A)} mol/L`,
        `[HA] = C × 1/(1+r) = ${fmt(HA)} mol/L`,
        `moles A⁻ in ${V} L = ${fmt(A * V)} mol`,
        `moles HA in ${V} L = ${fmt(HA * V)} mol`,
      ],
    };
  }, [pH, pKa, total, volume]);

  const saveToNotebook = async () => {
    try {
      await api.notebookSave({
        type: "calculation",
        title: `Buffer @ pH ${pH} (pKa ${pKa})`,
        content: { pH, pKa, total, volume, A, HA, molA, molHA, ratio, steps },
      });
      toast.success("Saved to notebook");
    } catch {
      toast.error("Failed to save");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-4">
        <div className="mv-card p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <F label={<>Target <Term id="ph">pH</Term></>} v={pH} on={setPH} testId="buffer-ph" />
          <F label={<Term id="pka">pKa</Term>} v={pKa} on={setPKa} testId="buffer-pka" />
          <F label={<>Total <Term id="buffer">buffer</Term> concentration (mol/L)</>} v={total} on={setTotal} testId="buffer-total" />
          <F label="Volume (L)" v={volume} on={setVolume} testId="buffer-volume" />
        </div>

        <div className="mv-card p-6">
          <div className="text-sm font-semibold text-slate-900 mb-2">Step-by-step</div>
          <ol className="space-y-1.5 text-sm text-slate-700">
            {steps.map((s, i) => (
              <li key={i} className="mv-formula">{s}</li>
            ))}
          </ol>
          <div className="mt-6">
            <div className="text-sm font-semibold text-slate-900 mb-2">Common pKa values</div>
            <ul className="text-sm text-slate-600 list-disc pl-5 space-y-1">
              <li>Phosphate (H₂PO₄⁻ / HPO₄²⁻): 7.20</li>
              <li>Tris (TrisH⁺ / Tris): 8.06 (25 °C)</li>
              <li>HEPES: 7.55</li>
              <li>Acetate (CH₃COOH / CH₃COO⁻): 4.76</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
        <ResultCard
          label="[A⁻] conjugate base"
          value={A}
          unit="mol/L"
          onSave={saveToNotebook}
          onAsk={() =>
            navigate(
              `/assistant?q=${encodeURIComponent(
                `Prepare a ${total} M buffer at pH ${pH} with pKa ${pKa}, final volume ${volume} L. Give a full recipe.`
              )}`
            )
          }
          testId="buffer-result-A"
        />
        <div className="mv-card p-6">
          <div className="text-xs uppercase tracking-wide font-medium text-slate-500">[HA] weak acid</div>
          <div className="mono text-2xl font-bold text-slate-900 mt-1" data-testid="buffer-result-HA">
            {fmt(HA)} <span className="text-slate-500 text-sm">mol/L</span>
          </div>
          <div className="mt-4 text-xs text-slate-500 mono">
            Moles needed → A⁻: {fmt(molA)} · HA: {fmt(molHA)}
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

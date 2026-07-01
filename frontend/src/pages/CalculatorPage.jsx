import { useParams, Link } from "react-router-dom";
import { findCalculator, CALCULATORS } from "@/lib/calculators";
import MolarityCalc from "@/components/calculators/MolarityCalc";
import DilutionCalc from "@/components/calculators/DilutionCalc";
import BufferCalc from "@/components/calculators/BufferCalc";
import DNAProteinCalc from "@/components/calculators/DNAProteinCalc";
import { ArrowLeft } from "lucide-react";

const MAP = {
  molarity: MolarityCalc,
  dilution: DilutionCalc,
  buffer: BufferCalc,
  "dna-protein": DNAProteinCalc,
};

export default function CalculatorPage() {
  const { slug } = useParams();
  const meta = findCalculator(slug);
  const Comp = MAP[slug];

  if (!meta || !Comp) {
    return (
      <div className="mv-container py-24 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Calculator not found</h1>
        <Link to="/" className="mv-btn-ghost mt-6 inline-flex">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="mv-container py-10 sm:py-14" data-testid={`calculator-page-${slug}`}>
      <Link to="/" className="text-sm text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </Link>
      <div className="max-w-3xl">
        <div className="mv-chip mb-3">{meta.category}</div>
        <h1 className="text-3xl sm:text-4xl tracking-tight font-extrabold text-slate-900">{meta.name}</h1>
        <p className="text-slate-600 mt-2">{meta.tagline}</p>
      </div>

      <div className="mt-8">
        <Comp />
      </div>

      <div className="mt-16">
        <h3 className="font-heading font-bold text-slate-900 text-lg tracking-tight mb-4">Related calculators</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {CALCULATORS.filter((c) => c.slug !== slug).map((c) => (
            <Link
              to={`/calculator/${c.slug}`}
              key={c.slug}
              data-testid={`related-calc-${c.slug}`}
              className="mv-card mv-card-hover p-4"
            >
              <div className="text-sm font-semibold text-slate-900">{c.name}</div>
              <div className="text-xs text-slate-500 mt-1 line-clamp-2">{c.tagline}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

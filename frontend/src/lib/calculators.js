/**
 * Calculator catalog + shared helpers for Molvix AI.
 */
export const CALCULATORS = [
  {
    slug: "molarity",
    name: "Molarity",
    icon: "flask-conical",
    tagline: "Compute mass, moles, molarity or volume.",
    category: "Solutions",
    color: "bg-blue-50 text-blue-600",
    formula: "M = n / V   |   n = mass / MW",
  },
  {
    slug: "dilution",
    name: "Dilution (C₁V₁ = C₂V₂)",
    icon: "beaker",
    tagline: "Solve any variable in the classic dilution equation.",
    category: "Solutions",
    color: "bg-emerald-50 text-emerald-600",
    formula: "C₁ · V₁ = C₂ · V₂",
  },
  {
    slug: "buffer",
    name: "Buffer (Henderson–Hasselbalch)",
    icon: "test-tube-diagonal",
    tagline: "Match acid/base ratio for a target pH.",
    category: "Buffers",
    color: "bg-violet-50 text-violet-600",
    formula: "pH = pKa + log([A⁻] / [HA])",
  },
  {
    slug: "dna-protein",
    name: "DNA / Protein Concentration",
    icon: "dna",
    tagline: "Get concentration & purity from A260 / A280.",
    category: "Nucleic acids",
    color: "bg-amber-50 text-amber-600",
    formula: "[DNA] (µg/mL) = A260 × 50 × dilution",
  },
];

export function findCalculator(slug) {
  return CALCULATORS.find((c) => c.slug === slug);
}

export function fmt(n, digits = 4) {
  if (n === null || n === undefined || Number.isNaN(n) || !Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 0.001 || abs >= 1e6)) return n.toExponential(3);
  return Number(n.toFixed(digits)).toString();
}

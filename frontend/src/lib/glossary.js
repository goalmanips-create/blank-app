/**
 * Molvix AI – Scientific glossary used by Beginner Mode ⓘ tooltips.
 * Keyed by lower-case term id. Related links point to /calculator/{slug}.
 */
export const GLOSSARY = {
  molarity: {
    title: "Molarity (M)",
    definition:
      "The amount of substance (in moles) of a solute dissolved per litre of solution. Written as mol/L or M.",
    formula: "M = n / V",
    example: "1 M NaCl means 58.44 g of NaCl dissolved to a final volume of 1 L.",
    related: [{ label: "Molarity Calculator", to: "/calculator/molarity" }],
  },
  molality: {
    title: "Molality (m)",
    definition: "Moles of solute per kilogram of solvent — independent of temperature.",
    formula: "m = n / mass_solvent(kg)",
  },
  moles: {
    title: "Moles (mol)",
    definition:
      "The SI unit for the amount of a substance. 1 mole = 6.022 × 10²³ particles (Avogadro's number).",
    formula: "n = mass / MW",
  },
  mw: {
    title: "Molecular weight (MW)",
    definition:
      "The mass of one mole of a substance, in grams per mole (g/mol). Also called molar mass.",
    example: "MW of NaCl = 22.99 (Na) + 35.45 (Cl) = 58.44 g/mol.",
  },
  dilution: {
    title: "Dilution",
    definition:
      "Reducing a solution's concentration by adding more solvent. Uses the equation C₁V₁ = C₂V₂.",
    formula: "C₁ · V₁ = C₂ · V₂",
    related: [{ label: "Dilution Calculator", to: "/calculator/dilution" }],
  },
  buffer: {
    title: "Buffer",
    definition:
      "A solution that resists changes in pH when small amounts of acid or base are added. Made of a weak acid and its conjugate base.",
    formula: "pH = pKa + log([A⁻]/[HA])",
    related: [{ label: "Buffer Calculator", to: "/calculator/buffer" }],
  },
  pka: {
    title: "pKa",
    definition:
      "The negative log of the acid dissociation constant. A buffer works best within ±1 pH unit of its pKa.",
    example: "Phosphate buffer has pKa ≈ 7.2, so it buffers well around physiological pH.",
  },
  ph: {
    title: "pH",
    definition: "A measure of acidity: pH = −log₁₀[H⁺]. Neutral water = 7.",
  },
  a260: {
    title: "A260",
    definition:
      "Absorbance at 260 nm — used to quantify nucleic acids because DNA and RNA absorb strongly at this wavelength.",
    formula: "[dsDNA] (µg/mL) = A260 × 50 × dilution",
  },
  a280: {
    title: "A280",
    definition:
      "Absorbance at 280 nm — used to detect protein contamination and estimate protein concentration.",
  },
  purity: {
    title: "A260/A280 purity",
    definition:
      "Ratio used to check nucleic acid purity. Pure DNA ≈ 1.8, pure RNA ≈ 2.0. Lower values indicate protein or phenol contamination.",
  },
  warburg: {
    title: "Warburg–Christian",
    definition:
      "Quick estimate of protein concentration from UV absorbances: [protein] ≈ 1.55·A280 − 0.76·A260 (mg/mL).",
  },
  cfu: {
    title: "CFU",
    definition:
      "Colony Forming Unit — the number of viable microbial cells that can grow into a colony. Reported as CFU/mL.",
  },
  od600: {
    title: "OD600",
    definition:
      "Optical density at 600 nm — used to estimate bacterial cell density in a culture.",
  },
  stock: {
    title: "Stock solution",
    definition:
      "A concentrated solution kept for later dilution to working strength (e.g. 10× PBS → 1× PBS).",
  },
  pbs: {
    title: "PBS",
    definition:
      "Phosphate-Buffered Saline — an isotonic buffer around pH 7.4 used to wash cells and dilute reagents.",
  },
  tae: {
    title: "TAE",
    definition:
      "Tris-Acetate-EDTA — a running buffer for DNA agarose gel electrophoresis.",
  },
};

export function term(id) {
  return GLOSSARY[id?.toLowerCase()];
}

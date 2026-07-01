import { Link } from "react-router-dom";
import {
  FlaskConical, Beaker, TestTubeDiagonal, Dna, Sparkles,
  ArrowRight, Zap, BookOpen, NotebookPen, FileText, Library,
} from "lucide-react";
import { CALCULATORS } from "@/lib/calculators";

const iconMap = {
  "flask-conical": FlaskConical,
  beaker: Beaker,
  "test-tube-diagonal": TestTubeDiagonal,
  dna: Dna,
};

const HERO_IMG =
  "https://images.unsplash.com/photo-1781708166347-898b7f09cd1b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MDV8MHwxfHNlYXJjaHwxfHxjbGVhbiUyMGxhYm9yYXRvcnklMjBhYnN0cmFjdHxlbnwwfHx8fDE3ODI5MjE3NTR8MA&ixlib=rb-4.1.0&q=85";

export default function HomePage() {
  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 -z-10 opacity-[0.35]"
          style={{
            backgroundImage: `url(${HERO_IMG})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "blur(6px)",
          }}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/60 via-white/85 to-white" />

        <div className="mv-container pt-16 pb-24 sm:pt-24 sm:pb-32">
          <div className="max-w-3xl">
            <div className="mv-chip mb-6" data-testid="hero-badge">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              Powered by Claude Sonnet 4.5
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl tracking-tight font-extrabold text-slate-900">
              Smarter Science.<br />
              <span className="text-slate-500">Simpler Labs.</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              Molvix AI is your intelligent laboratory workspace — calculators, reagent recipes,
              protocol guidance and a 24/7 AI lab mentor. Built for students and researchers who
              want answers, not manuals.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/assistant" className="mv-btn-primary" data-testid="hero-cta-assistant">
                Ask Molvix AI <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/calculator/molarity" className="mv-btn-ghost" data-testid="hero-cta-calculators">
                Try a Calculator
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* POPULAR CALCULATORS */}
      <section className="mv-container -mt-12 sm:-mt-16 pb-20">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl tracking-tight font-bold text-slate-900">Popular calculators</h2>
            <p className="text-slate-500 mt-1">Live results, step-by-step explanations, worked examples.</p>
          </div>
          <Link to="/assistant" className="hidden sm:inline-flex text-sm text-slate-600 hover:text-slate-900 items-center gap-1">
            All tools <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" data-testid="popular-calculators-grid">
          {CALCULATORS.map((c) => {
            const Icon = iconMap[c.icon] || FlaskConical;
            return (
              <Link
                to={`/calculator/${c.slug}`}
                key={c.slug}
                data-testid={`calc-card-${c.slug}`}
                className="mv-card mv-card-hover p-5 flex flex-col gap-4 group"
              >
                <div className={`w-11 h-11 rounded-xl grid place-items-center ${c.color}`}>
                  <Icon className="w-5 h-5" strokeWidth={1.8} />
                </div>
                <div>
                  <div className="font-heading font-semibold text-slate-900 tracking-tight">{c.name}</div>
                  <div className="text-sm text-slate-500 mt-1">{c.tagline}</div>
                </div>
                <div className="mv-formula text-xs mt-auto">{c.formula}</div>
                <div className="text-sm text-slate-500 flex items-center gap-1 group-hover:text-slate-900 transition-colors">
                  Open <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* QUICK ACTIONS */}
      <section className="mv-container pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <Link to="/reagent-prep" className="mv-ai-surface mv-card-hover p-6 flex flex-col gap-3" data-testid="qa-reagent">
            <div className="flex items-center gap-2 text-indigo-600 text-sm font-medium">
              <Zap className="w-4 h-4" /> Reagent Prep
            </div>
            <h3 className="text-lg font-bold tracking-tight text-slate-900">
              “Prepare 500 mL of 1 M NaCl”
            </h3>
            <p className="text-sm text-slate-600">
              Type in plain English — the AI writes the recipe & label.
            </p>
          </Link>
          <Link to="/library" className="mv-card mv-card-hover p-6 flex flex-col gap-3" data-testid="qa-library">
            <div className="flex items-center gap-2 text-slate-700 text-sm font-medium">
              <Library className="w-4 h-4" /> Library
            </div>
            <h3 className="text-lg font-bold tracking-tight text-slate-900">
              Chemicals, buffers & media
            </h3>
            <p className="text-sm text-slate-600">
              Curated reference of the reagents you&apos;ll actually use.
            </p>
          </Link>
          <Link to="/notebook" className="mv-card mv-card-hover p-6 flex flex-col gap-3" data-testid="qa-notebook">
            <div className="flex items-center gap-2 text-slate-700 text-sm font-medium">
              <NotebookPen className="w-4 h-4" /> Notebook
            </div>
            <h3 className="text-lg font-bold tracking-tight text-slate-900">
              Your work, kept together.
            </h3>
            <p className="text-sm text-slate-600">
              Save calculations, recipes and notes.
            </p>
          </Link>
          <Link to="/report" className="mv-card mv-card-hover p-6 flex flex-col gap-3" data-testid="qa-report">
            <div className="flex items-center gap-2 text-slate-700 text-sm font-medium">
              <FileText className="w-4 h-4" /> Lab Reports
            </div>
            <h3 className="text-lg font-bold tracking-tight text-slate-900">
              Draft & export as PDF.
            </h3>
            <p className="text-sm text-slate-600">
              Turn observations into a clean report.
            </p>
          </Link>
        </div>
      </section>

      {/* CATEGORIES / FEATURES */}
      <section className="mv-container pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white grid place-items-center mb-3">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="font-heading font-bold text-slate-900 text-lg tracking-tight">AI-first workspace</h3>
            <p className="text-slate-600 text-sm mt-1">Every calculator and page has a Molvix AI shortcut. Ask anything, anytime.</p>
          </div>
          <div>
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white grid place-items-center mb-3">
              <BookOpen className="w-4 h-4" />
            </div>
            <h3 className="font-heading font-bold text-slate-900 text-lg tracking-tight">Step-by-step, always</h3>
            <p className="text-slate-600 text-sm mt-1">Formulas, worked examples and common mistakes shown next to every result.</p>
          </div>
          <div>
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white grid place-items-center mb-3">
              <Zap className="w-4 h-4" />
            </div>
            <h3 className="font-heading font-bold text-slate-900 text-lg tracking-tight">Live results</h3>
            <p className="text-slate-600 text-sm mt-1">Numbers update the moment you type — no submit buttons, no page reloads.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

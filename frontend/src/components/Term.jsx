import { Info } from "lucide-react";
import { Link } from "react-router-dom";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { term } from "@/lib/glossary";
import { useBeginner } from "@/lib/beginner";

/**
 * Wrap any scientific term with a Beginner Mode info popover.
 *   <Term id="molarity">Molarity</Term>
 * If Beginner Mode is off (or term is unknown) the wrapper renders children only.
 */
export default function Term({ id, children }) {
  const { on } = useBeginner();
  const t = term(id);
  if (!on || !t) return <>{children}</>;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid={`term-${id}`}
          className="group inline-flex items-baseline gap-1 border-b border-dotted border-indigo-300 hover:border-indigo-500 text-left"
        >
          {children}
          <Info
            className="w-3 h-3 shrink-0 translate-y-[1px] text-indigo-400 group-hover:text-indigo-600"
            strokeWidth={2.2}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-4" data-testid={`term-content-${id}`}>
        <div className="text-[10px] uppercase tracking-wide text-indigo-500 font-medium">
          Beginner mode
        </div>
        <div className="mt-1 font-heading font-bold text-slate-900 tracking-tight">
          {t.title}
        </div>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.definition}</p>
        {t.formula && (
          <div className="mv-formula mt-3 text-xs">{t.formula}</div>
        )}
        {t.example && (
          <div className="mt-3 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Example:</span> {t.example}
          </div>
        )}
        {t.related?.length ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {t.related.map((r, i) => (
              <Link
                key={i}
                to={r.to}
                className="mv-chip hover:border-indigo-300 hover:text-indigo-600"
              >
                {r.label} →
              </Link>
            ))}
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

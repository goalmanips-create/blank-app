import { Link, NavLink, useNavigate } from "react-router-dom";
import { Search, NotebookPen, Sparkles, FlaskConical, GraduationCap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { CHEMICALS, BUFFERS, MEDIA } from "@/lib/library";
import { useBeginner } from "@/lib/beginner";

const nav = [
  { to: "/", label: "Home" },
  { to: "/assistant", label: "AI Assistant" },
  { to: "/reagent-prep", label: "Reagent Prep" },
  { to: "/library", label: "Library" },
  { to: "/notebook", label: "Notebook" },
  { to: "/report", label: "Reports" },
];

function searchLibrary(q) {
  const s = q.trim().toLowerCase();
  if (s.length < 2) return [];
  const out = [];
  for (const c of CHEMICALS) {
    if (`${c.name} ${c.formula} ${c.cas}`.toLowerCase().includes(s))
      out.push({ kind: "chemical", slug: c.name, name: c.name, purpose: `${c.formula} · ${c.use}` });
  }
  for (const b of BUFFERS) {
    if (`${b.name} ${b.recipe}`.toLowerCase().includes(s))
      out.push({ kind: "buffer", slug: b.name, name: b.name, purpose: b.recipe });
  }
  for (const m of MEDIA) {
    if (`${m.name} ${m.type} ${m.components}`.toLowerCase().includes(s))
      out.push({ kind: "medium", slug: m.name, name: m.name, purpose: `${m.type} · ${m.use}` });
  }
  return out.slice(0, 6);
}

export default function Header() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const { on: beginnerOn, toggle: toggleBeginner } = useBeginner();

  useEffect(() => {
    const t = setTimeout(async () => {
      if (q.trim().length < 2) {
        setResults([]);
        return;
      }
      try {
        const data = await api.search(q);
        const backend = data.results || [];
        const local = searchLibrary(q);
        setResults([...backend, ...local]);
      } catch {
        setResults(searchLibrary(q));
      }
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onClick = (e) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const go = (r) => {
    setOpen(false);
    setQ("");
    if (r.kind === "calculator") navigate(`/calculator/${r.slug}`);
    else if (r.kind === "notebook") navigate(`/notebook`);
    else if (r.kind === "chemical" || r.kind === "buffer" || r.kind === "medium")
      navigate(`/library`);
    else navigate(`/assistant?q=${encodeURIComponent(r.name)}`);
  };

  return (
    <header className="sticky top-0 z-40 mv-glass" data-testid="app-header">
      <div className="mv-container flex items-center gap-6 py-3.5">
        <Link to="/" className="flex items-center gap-2 shrink-0" data-testid="logo-home-link">
          <div className="w-8 h-8 rounded-lg bg-slate-900 grid place-items-center text-white">
            <FlaskConical className="w-4 h-4" strokeWidth={2} />
          </div>
          <div className="leading-tight">
            <div className="font-heading font-extrabold tracking-tight text-slate-900 text-[17px]">
              Molvix AI<sup className="text-[9px] font-medium">™</sup>
            </div>
            <div className="text-[10px] text-slate-500 -mt-0.5">Smarter Science. Simpler Labs.</div>
          </div>
        </Link>

        <div ref={ref} className="relative flex-1 max-w-xl mx-auto">
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-4 py-2 shadow-sm focus-within:border-blue-400 focus-within:shadow-md transition-all">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              data-testid="universal-search-input"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              placeholder="Search calculators, protocols, chemicals…"
              className="w-full bg-transparent outline-none text-sm text-slate-800 placeholder-slate-400"
            />
            <kbd className="hidden md:inline text-[10px] font-mono text-slate-400 border border-slate-200 rounded px-1.5 py-0.5">⌘K</kbd>
          </div>
          {open && (q.trim().length >= 2) && (
            <div className="absolute left-0 right-0 mt-2 mv-card overflow-hidden" data-testid="search-results-dropdown">
              {results.length === 0 ? (
                <div className="px-4 py-6 text-sm text-slate-500 text-center">No matches for “{q}”.</div>
              ) : (
                <ul className="max-h-80 overflow-auto mv-scroll">
                  {results.map((r, i) => (
                    <li
                      key={i}
                      onClick={() => go(r)}
                      data-testid={`search-result-${r.slug}`}
                      className="px-4 py-3 hover:bg-slate-50 cursor-pointer flex items-start gap-3"
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-100 grid place-items-center shrink-0">
                        {r.kind === "notebook" ? (
                          <NotebookPen className="w-4 h-4 text-slate-500" />
                        ) : (
                          <Sparkles className="w-4 h-4 text-indigo-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{r.name}</div>
                        <div className="text-xs text-slate-500 truncate">{r.purpose}</div>
                      </div>
                      <span className="ml-auto mv-chip capitalize">{r.kind}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <nav className="hidden md:flex items-center gap-1">
          {nav.slice(1).map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              data-testid={`nav-${n.to.replace(/\//g, "") || "home"}`}
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? "text-slate-900 bg-slate-100" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
          <button
            onClick={toggleBeginner}
            data-testid="beginner-mode-toggle"
            title={beginnerOn ? "Beginner mode is ON — click to turn off" : "Beginner mode is OFF — click to turn on"}
            className={`ml-2 flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              beginnerOn
                ? "bg-indigo-50 text-indigo-600 border border-indigo-100"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50 border border-transparent"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            {beginnerOn ? "Beginner: on" : "Beginner: off"}
          </button>
        </nav>
      </div>
    </header>
  );
}

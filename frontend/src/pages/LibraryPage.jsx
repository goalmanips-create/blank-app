import { useMemo, useState } from "react";
import { CHEMICALS, BUFFERS, MEDIA } from "@/lib/library";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, FlaskConical, TestTubeDiagonal, Beaker } from "lucide-react";

export default function LibraryPage() {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("chemicals");

  const filter = (rows, keys) => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) => keys.some((k) => (r[k] ?? "").toString().toLowerCase().includes(s)));
  };

  const chemicals = useMemo(
    () => filter(CHEMICALS, ["name", "formula", "cas", "category", "use"]),
    [q]
  );
  const buffers = useMemo(() => filter(BUFFERS, ["name", "recipe", "use", "range"]), [q]);
  const media = useMemo(() => filter(MEDIA, ["name", "type", "components", "use"]), [q]);

  return (
    <div className="mv-container py-10" data-testid="library-page">
      <div className="max-w-3xl">
        <div className="mv-chip mb-3">Library</div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
          Chemicals, buffers & media
        </h1>
        <p className="text-slate-600 mt-2">
          A curated reference of the reagents you&apos;ll actually use — searchable and copy-friendly.
        </p>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <div className="flex-1 max-w-lg flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 shadow-sm focus-within:border-blue-400">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            data-testid="library-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, formula, CAS…"
            className="w-full bg-transparent outline-none text-sm"
          />
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-6">
        <TabsList className="bg-slate-100">
          <TabsTrigger value="chemicals" data-testid="library-tab-chemicals" className="gap-1.5">
            <FlaskConical className="w-3.5 h-3.5" /> Chemicals <span className="text-slate-400">({chemicals.length})</span>
          </TabsTrigger>
          <TabsTrigger value="buffers" data-testid="library-tab-buffers" className="gap-1.5">
            <TestTubeDiagonal className="w-3.5 h-3.5" /> Buffers <span className="text-slate-400">({buffers.length})</span>
          </TabsTrigger>
          <TabsTrigger value="media" data-testid="library-tab-media" className="gap-1.5">
            <Beaker className="w-3.5 h-3.5" /> Media <span className="text-slate-400">({media.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="chemicals" className="mt-6">
          <div className="mv-card overflow-hidden">
            <table className="w-full text-sm" data-testid="library-chemicals-table">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <Th>Name</Th><Th>Formula</Th><Th>MW</Th><Th>CAS</Th><Th>Category</Th><Th>Use</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {chemicals.map((c) => (
                  <tr key={c.name} className="hover:bg-slate-50">
                    <Td className="font-medium text-slate-900">{c.name}</Td>
                    <Td className="mono">{c.formula}</Td>
                    <Td className="mono">{c.mw ?? "—"}</Td>
                    <Td className="mono text-slate-500">{c.cas}</Td>
                    <Td><span className="mv-chip">{c.category}</span></Td>
                    <Td className="text-slate-600">{c.use}</Td>
                  </tr>
                ))}
                {chemicals.length === 0 && <EmptyRow cols={6} />}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="buffers" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="library-buffers-grid">
            {buffers.map((b) => (
              <div key={b.name} className="mv-card p-5">
                <div className="flex items-center gap-2">
                  <div className="font-heading font-bold text-slate-900 tracking-tight">{b.name}</div>
                  <span className="mv-chip">pKa {b.pka}</span>
                </div>
                <div className="text-xs text-slate-500 mt-1">Effective pH range: {b.range}</div>
                <div className="mv-formula mt-3 text-xs">{b.recipe}</div>
                <div className="text-sm text-slate-600 mt-2">{b.use}</div>
              </div>
            ))}
            {buffers.length === 0 && <div className="col-span-2 text-slate-500 text-sm">No buffers match.</div>}
          </div>
        </TabsContent>

        <TabsContent value="media" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="library-media-grid">
            {media.map((m) => (
              <div key={m.name} className="mv-card p-5">
                <div className="flex items-center gap-2">
                  <div className="font-heading font-bold text-slate-900 tracking-tight">{m.name}</div>
                  <span className="mv-chip">{m.type}</span>
                </div>
                <div className="text-xs text-slate-500 mt-1">pH {m.ph}</div>
                <div className="mv-formula mt-3 text-xs">{m.components}</div>
                <div className="text-sm text-slate-600 mt-2">{m.use}</div>
              </div>
            ))}
            {media.length === 0 && <div className="col-span-2 text-slate-500 text-sm">No media match.</div>}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Th({ children }) {
  return <th className="text-left font-medium px-4 py-3">{children}</th>;
}
function Td({ children, className = "" }) {
  return <td className={`px-4 py-3 align-top ${className}`}>{children}</td>;
}
function EmptyRow({ cols }) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-10 text-center text-slate-500 text-sm">
        No matches — try a different search.
      </td>
    </tr>
  );
}

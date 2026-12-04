import { useRef, useState } from "react";
import { useOutletContext } from "react-router";
import type { EditorContext } from "../EditorShell";
import type { Article } from "../../noteData";
import RelatedSearchModal from "../../components/RelatedSearchModal";

// "Contenido Relacionado" tab, following the Figma "5-Contenido Relacionado" flow:
// 00 empty → "Buscar" modal (search, filters, table, pagination) → 02 selected list:
// sort by ID / Título / Fecha, drag ≡ to reorder (the lifted row from Figma), ✕ to remove.

type SortKey = "id" | "title" | "ts";

function Caret({ dir }: { dir: "asc" | "desc" | null }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={`inline-block ml-1 transition-transform ${dir === "asc" ? "rotate-180" : ""} ${dir ? "text-[#1a73e8]" : "text-[#2d353c]"}`}>
      <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ContenidoRelacionado() {
  const { related, setRelated } = useOutletContext<EditorContext>();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [drag, setDrag] = useState<{ id: string; dy: number; target: number } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Sorting reorders the list itself, so the order shown is the order saved (and drag keeps working).
  function sortBy(key: SortKey) {
    const dir = sort?.key === key && sort.dir === "asc" ? "desc" : "asc";
    setSort({ key, dir });
    setRelated(list => [...list].sort((a, b) => {
      const c = key === "ts" ? a.ts - b.ts : String(a[key]).localeCompare(String(b[key]));
      return dir === "asc" ? c : -c;
    }));
  }

  function startDrag(id: string, e: React.PointerEvent) {
    e.preventDefault();
    const from = related.findIndex(r => r.id === id);
    const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-related-row]") ?? []);
    const mids = rows.map(r => { const b = r.getBoundingClientRect(); return b.top + b.height / 2; });
    const targetAt = (y: number) => { const i = mids.findIndex(m => y < m); return i === -1 ? mids.length - 1 : i; };
    const startY = e.clientY;
    document.body.style.cursor = "grabbing";
    setDrag({ id, dy: 0, target: from });
    const move = (ev: PointerEvent) => setDrag({ id, dy: ev.clientY - startY, target: targetAt(ev.clientY) });
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.cursor = "";
      setDrag(null);
      const to = targetAt(ev.clientY);
      if (to !== from) { setSort(null); setRelated(l => { const n = [...l]; const [m] = n.splice(from, 1); n.splice(to, 0, m); return n; }); }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  return (
    <div className="flex-1 overflow-y-auto font-['Roboto',sans-serif] bg-white">
      {/* Header with quick search + Buscar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-10 min-h-[82px] py-3 border-b border-[#dee2e6]">
        <span className="text-[20px] font-semibold text-[#2d353c]">Contenido Relacionado</span>
        <div className="flex items-center gap-4">
          <form onSubmit={e => { e.preventDefault(); setSearchOpen(true); }} className="flex items-center gap-2 w-[300px] h-10 px-3 border border-[#dadce0] rounded-[6px] focus-within:border-[#5c96f6]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="6.5" stroke="#2d353c" strokeWidth="1.8" /><path d="M16 16l4 4" stroke="#2d353c" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar Contenido Relacionado" className="flex-1 min-w-0 outline-none text-[13px] text-[#2d353c] placeholder:text-[#9aa0a6]" />
            {query && <button type="button" onClick={() => setQuery("")} title="Limpiar" className="text-[#585858]"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></button>}
          </form>
          <button onClick={() => setSearchOpen(true)} className="h-9 px-4 border border-[#1a73e8] rounded-[6px] text-[14px] text-[#1a73e8] hover:bg-[#e8f0fe] transition-colors">Buscar</button>
        </div>
      </div>

      {related.length === 0 ? (
        /* 00 – nothing related yet */
        <button
          onClick={() => setSearchOpen(true)}
          className="mx-10 mt-10 w-[calc(100%-80px)] h-[200px] rounded-[6px] border-2 border-dashed border-[#dadce0] flex flex-col items-center justify-center gap-2 text-[#9aa0a6] hover:border-[#5c96f6] hover:text-[#5c96f6] transition-colors"
        >
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="13" height="16" rx="1.5" stroke="currentColor" strokeWidth="1.5" /><path d="M6 8h7M6 11h7M6 14h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><circle cx="17.5" cy="15.5" r="3" stroke="currentColor" strokeWidth="1.5" /><path d="M19.7 17.7L22 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          <span className="text-[14px]">La nota no tiene contenido relacionado</span>
          <span className="text-[12px]">Haz clic aquí o en <b>Buscar</b> para elegir notas</span>
        </button>
      ) : (
        /* 02 – selected notes */
        <div className="pb-10">
          <div className="flex items-center h-[64px] px-10 border-b border-[#dadce0] text-[15px] text-[#2d353c]">
            <span className="w-[42px]" />
            <button onClick={() => sortBy("id")} className="w-[100px] text-left">ID<Caret dir={sort?.key === "id" ? sort.dir : null} /></button>
            <button onClick={() => sortBy("title")} className="flex-1 text-left">Título<Caret dir={sort?.key === "title" ? sort.dir : null} /></button>
            <button onClick={() => sortBy("ts")} className="w-[240px] text-left">Fecha<Caret dir={sort?.key === "ts" ? sort.dir : null} /></button>
            <span className="w-8" />
          </div>
          <div ref={listRef} className="px-6 pt-2">
            {related.map((r: Article, i) => {
              const isDragged = drag?.id === r.id;
              const isTarget = drag && !isDragged && drag.target === i;
              return (
                <div
                  key={r.id}
                  data-related-row
                  className={`relative flex items-center h-[50px] px-4 text-[13px] text-[#2d353c] rounded-[4px] ${isDragged ? "z-20 bg-[#fff3d6] border border-[#1a73e8] shadow-[0_8px_20px_rgba(0,0,0,0.15)]" : "hover:bg-[#f8f9fa]"} animate-in fade-in duration-200`}
                  style={isDragged ? { transform: `translate(16px, ${drag!.dy}px)` } : undefined}
                >
                  {isTarget && <span className="absolute left-2 right-2 top-0 h-[2px] bg-[#1a73e8] rounded" />}
                  <button onPointerDown={e => startDrag(r.id, e)} title="Arrastrar para ordenar" className="w-[42px] h-full flex items-center cursor-grab touch-none text-[#2d353c]">
                    <svg width="18" height="14" viewBox="0 0 18 14" fill="none"><path d="M1 1.5h16M1 7h16M1 12.5h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                  </button>
                  <span className="w-[100px]">{r.id}</span>
                  <span className="flex-1 min-w-0 truncate pr-4" title={r.title}>{r.title}</span>
                  <span className="w-[240px] whitespace-nowrap">{r.date}</span>
                  <button onClick={() => setRelated(l => l.filter(x => x.id !== r.id))} title="Quitar" className="w-8 h-8 flex items-center justify-center text-[#2d353c] hover:text-[#d93025]">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                  </button>
                </div>
              );
            })}
          </div>
          <p className="px-10 mt-4 text-[12px] text-[#9aa0a6]">Arrastra ≡ para cambiar el orden en que aparecen en la nota.</p>
        </div>
      )}

      <RelatedSearchModal
        open={searchOpen}
        initialQuery={query}
        alreadyAdded={related.map(r => r.id)}
        onClose={() => setSearchOpen(false)}
        onAccept={items => { setRelated(l => [...l, ...items.filter(a => !l.some(x => x.id === a.id))]); setSearchOpen(false); setQuery(""); }}
      />
    </div>
  );
}

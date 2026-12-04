import { useEffect, useMemo, useRef, useState } from "react";
import { ARTICLES, type Article } from "../noteData";
import icRefrescar from "../../assets/icons/tb-refrescar.svg";
import icNuevo from "../../assets/icons/tb-nuevo.svg";
import icActivar from "../../assets/icons/tb-activar.svg";
import icDesactivar from "../../assets/icons/tb-desactivar.svg";
import icPublicar from "../../assets/icons/tb-publicar.svg";
import icBorrar from "../../assets/icons/tb-borrar.svg";
import icIndexar from "../../assets/icons/tb-indexar.svg";
import icColumnas from "../../assets/icons/tb-columnas.svg";
import icExpandir from "../../assets/icons/tb-expandir.svg";
import icActivo from "../../assets/icons/tb-estatus-activo.svg";
import icInactivo from "../../assets/icons/tb-estatus-inactivo.svg";

// "Buscar" modal from the Figma "5-Contenido Relacionado / 01 Buscador":
// search box, filter chips (Sección / Subsección / Fecha) with ✕, Más Filtros, expand, Show N entries,
// action toolbar (works on the checked rows), sortable table with column settings and a ⋮ menu per row,
// pagination and Aceptar.

type SortKey = "id" | "title" | "ts" | "user" | "tipo" | "fase" | "activo" | "seo" | "ux";
type Col = "user" | "tipo" | "fase" | "activo" | "seo" | "ux";
const COLS: [Col, string][] = [["user", "Usuario"], ["tipo", "Tipo"], ["fase", "Fase"], ["activo", "Estatus"], ["seo", "SEO"], ["ux", "UX"]];
const SECTIONS = ["Tecnología", "Economía", "Nacional", "Mundo", "Estilo de vida"] as const;
const SUBSECTIONS = ["Noticias", "Análisis", "Opinión"] as const;
const RANGES = [
  { id: "7", label: "Noviembre 23, 2026 - Noviembre 29, 2026", days: 7 },
  { id: "30", label: "Octubre 31, 2026 - Noviembre 29, 2026", days: 30 },
  { id: "1", label: "Noviembre 29, 2026 - Noviembre 29, 2026", days: 1 },
];
const subOf = (a: Article) => SUBSECTIONS[Number(a.id) % 3];

function SortArrows({ dir }: { dir: "asc" | "desc" | null }) {
  return (
    <svg width="9" height="12" viewBox="0 0 9 12" className="inline-block ml-1.5 -mt-0.5">
      <path d="M4.5 1L8 5H1z" fill={dir === "asc" ? "#1a73e8" : dir ? "#dadce0" : "#5f6368"} />
      <path d="M4.5 11L1 7h7z" fill={dir === "desc" ? "#1a73e8" : dir ? "#dadce0" : "#5f6368"} />
    </svg>
  );
}

// Dropdown chip from Figma ("00-Form/Dropdown/Value-02"): label, value box with a select inside, ✕ to clear.
function ChipSelect({ label, value, placeholder, options, onChange }: { label: string; value: string; placeholder: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <span className="flex items-center gap-1.5 text-[11px] text-[#6d757d] font-semibold">
      {label}
      <span className={`relative flex items-center h-7 border rounded-[4px] bg-white ${value ? "border-[#adb5bd]" : "border-dashed border-[#dadce0]"}`}>
        <select value={value} onChange={e => onChange(e.target.value)} className={`h-full appearance-none bg-transparent outline-none text-[11px] font-semibold pl-2 ${value ? "pr-6 text-[#2d353c]" : "pr-2 text-[#9aa0a6]"} cursor-pointer`}>
          <option value="">{placeholder}</option>
          {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {value && (
          <button onClick={() => onChange("")} title={`Quitar ${label}`} className="absolute right-1.5 text-[#6b7280] hover:text-[#111]">
            <svg width="9" height="9" viewBox="0 0 10 10" fill="none"><path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
          </button>
        )}
      </span>
    </span>
  );
}

export default function RelatedSearchModal({ open, initialQuery = "", alreadyAdded, onClose, onAccept }: {
  open: boolean;
  initialQuery?: string;
  alreadyAdded: string[];
  onClose: () => void;
  onAccept: (items: Article[]) => void;
}) {
  const [data, setData] = useState<Article[]>(ARTICLES);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("");
  const [subsection, setSubsection] = useState("");
  const [range, setRange] = useState("");
  const [moreFilters, setMoreFilters] = useState(false);
  const [onlyActive, setOnlyActive] = useState(false);
  const [onlyReleased, setOnlyReleased] = useState(false);
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "ts", dir: "desc" });
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [hidden, setHidden] = useState<Set<Col>>(new Set());
  const [colsOpen, setColsOpen] = useState(false);
  const [rowMenu, setRowMenu] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const toastTimer = useRef<number>();
  const newCount = useRef(0);

  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery); setSection(""); setSubsection(""); setRange("");
    setPage(1); setChecked(new Set()); setMoreFilters(false); setRowMenu(null); setColsOpen(false); setToast(null);
  }, [open, initialQuery]);

  // Close the ⋮ / column menus on any outside click.
  useEffect(() => {
    if (!rowMenu && !colsOpen) return;
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest("[data-menu]")) { setRowMenu(null); setColsOpen(false); } };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [rowMenu, colsOpen]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const newest = Math.max(...ARTICLES.map(a => a.ts));
    const days = RANGES.find(r => r.id === range)?.days;
    const list = data.filter(a =>
      (!q || a.title.toLowerCase().includes(q) || a.id.includes(q)) &&
      (!section || a.section === section) &&
      (!subsection || subOf(a) === subsection) &&
      (!days || newest - a.ts < days * 864e5) &&
      (!onlyActive || a.activo) &&
      (!onlyReleased || a.fase === "Liberado"),
    );
    const k = sort.key;
    return [...list].sort((a, b) => {
      const va = a[k] as string | number | boolean, vb = b[k] as string | number | boolean;
      const c = typeof va === "string" ? va.localeCompare(vb as string) : Number(va) - Number(vb);
      return sort.dir === "asc" ? c : -c;
    });
  }, [data, query, section, subsection, range, onlyActive, onlyReleased, sort]);

  if (!open) return null;

  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const current = Math.min(page, pages);
  const pageRows = rows.slice((current - 1) * perPage, current * perPage);
  const allOnPage = pageRows.length > 0 && pageRows.every(r => checked.has(r.id) || alreadyAdded.includes(r.id));
  const show = (c: Col) => !hidden.has(c);
  const toggle = (id: string) => setChecked(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const sortBy = (key: SortKey) => setSort(s => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));

  function notify(msg: string, ids: string[] = []) {
    setToast(msg);
    setFlash(new Set(ids));
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => { setToast(null); setFlash(new Set()); }, 2200);
  }
  const patch = (ids: string[], p: Partial<Article>) => setData(d => d.map(a => (ids.includes(a.id) ? { ...a, ...p } : a)));
  const plural = (n: number, s: string) => `${n} ${s}${n === 1 ? "" : "s"}`;

  // Toolbar actions apply to the checked rows (Refrescar and Nuevo don't need a selection).
  function act(action: string, only?: string) {
    const ids = only ? [only] : [...checked];
    if (!ids.length && !["Refrescar", "Nuevo"].includes(action)) { notify("Selecciona al menos una nota"); return; }
    switch (action) {
      case "Refrescar":
        setRefreshing(true);
        window.setTimeout(() => { setRefreshing(false); notify("Resultados actualizados"); }, 700);
        break;
      case "Nuevo": {
        newCount.current += 1;
        const a: Article = { ...ARTICLES[0], id: String(2291800 + newCount.current), title: `Nueva nota sin título ${newCount.current}`, ts: Date.now(), date: "Diciembre 4, 2026 | Ahora", user: "genive.contreras@elsitio.com", section: (section || "Nacional") as Article["section"], fase: "Edición", activo: false, seo: 0, ux: 0 };
        setData(d => [a, ...d]);
        setSort({ key: "ts", dir: "desc" }); setPage(1);
        notify("Nota nueva creada en Edición", [a.id]);
        break;
      }
      case "Activar": patch(ids, { activo: true }); notify(`${plural(ids.length, "nota")} activada${ids.length === 1 ? "" : "s"}`, ids); break;
      case "Desactivar": patch(ids, { activo: false }); notify(`${plural(ids.length, "nota")} desactivada${ids.length === 1 ? "" : "s"}`, ids); break;
      case "Guardar y Publicar": patch(ids, { fase: "Liberado", activo: true }); notify(`${plural(ids.length, "nota")} publicada${ids.length === 1 ? "" : "s"}`, ids); break;
      case "Borrar":
        setData(d => d.filter(a => !ids.includes(a.id)));
        setChecked(s => { const n = new Set(s); ids.forEach(i => n.delete(i)); return n; });
        notify(`${plural(ids.length, "nota")} borrada${ids.length === 1 ? "" : "s"}`);
        break;
      case "Indexar": notify(`${plural(ids.length, "nota")} enviada${ids.length === 1 ? "" : "s"} a indexar`, ids); break;
    }
  }

  const toolbar: [string, string][] = [["Refrescar", icRefrescar], ["Nuevo", icNuevo], ["Activar", icActivar], ["Desactivar", icDesactivar], ["Guardar y Publicar", icPublicar], ["Borrar", icBorrar], ["Indexar", icIndexar]];
  const Th = ({ k, children }: { k: SortKey; children: React.ReactNode }) => (
    <th className="text-left font-semibold text-[12px] text-[#2d353c] py-3 px-2 whitespace-nowrap cursor-pointer select-none" onClick={() => sortBy(k)}>
      {children}<SortArrows dir={sort.key === k ? sort.dir : null} />
    </th>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-in fade-in duration-150" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className={`relative bg-white shadow-xl flex flex-col font-['Roboto',sans-serif] transition-all duration-200 ${expanded ? "w-screen h-screen rounded-none" : "w-[1090px] max-w-[96vw] max-h-[94vh] rounded-[8px] animate-in zoom-in-95 duration-150"}`}>
        <div className="flex items-center justify-between px-7 h-[62px] border-b border-[#dadce0] shrink-0">
          <span className="text-[18px] font-semibold text-[#2d353c]">Buscar</span>
          <button onClick={onClose} title="Cerrar" className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#f0f0f0] text-[#585858]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>

        {/* Buscador + filter chips + Más Filtros + expand */}
        <div className="relative bg-[#f8f9fa] px-6 py-5 flex flex-wrap items-center gap-x-5 gap-y-3 shrink-0 pr-14">
          <span className="text-[18px] font-semibold text-[#2d353c]">Buscador</span>
          <input
            autoFocus
            value={query}
            onChange={e => { setQuery(e.target.value); setPage(1); }}
            placeholder="“Trabajo remoto”"
            className="w-[170px] h-[30px] px-3 border border-[#dadce0] rounded-[4px] text-[12px] text-[#2d353c] placeholder:text-[#adb5bd] outline-none focus:border-[#5c96f6]"
          />
          <ChipSelect label="Sección" value={section} placeholder="Todas" options={SECTIONS.map(s => [s, s])} onChange={v => { setSection(v); setPage(1); }} />
          <ChipSelect label="Subsección" value={subsection} placeholder="Todos" options={SUBSECTIONS.map(s => [s, s])} onChange={v => { setSubsection(v); setPage(1); }} />
          <ChipSelect label="Fecha" value={range} placeholder="Cualquier fecha" options={RANGES.map(r => [r.id, r.label])} onChange={v => { setRange(v); setPage(1); }} />
          <button onClick={() => setMoreFilters(m => !m)} className={`h-[26px] px-3 rounded-[4px] border text-[12px] font-semibold ${moreFilters ? "bg-[#0078ff] border-[#0078ff] text-white" : "border-[#0078ff] text-[#0078ff] hover:bg-[#e8f0fe]"}`}>Más Filtros</button>
          <button onClick={() => setExpanded(x => !x)} title={expanded ? "Reducir" : "Expandir"} className="absolute right-6 top-6 w-5 h-5 flex items-center justify-center rounded hover:bg-[#e9ecef]">
            <img src={icExpandir} alt="" width={16} height={16} />
          </button>
          {moreFilters && (
            <div className="basis-full flex gap-5 text-[12px] text-[#585858] animate-in fade-in slide-in-from-top-1">
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={onlyActive} onChange={e => { setOnlyActive(e.target.checked); setPage(1); }} className="accent-[#1a73e8]" /> Solo activos</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={onlyReleased} onChange={e => { setOnlyReleased(e.target.checked); setPage(1); }} className="accent-[#1a73e8]" /> Solo liberados</label>
            </div>
          )}
        </div>

        {/* Show N entries + action toolbar */}
        <div className="flex flex-wrap items-center gap-4 px-7 pt-4 pb-2 shrink-0">
          <span className="flex items-center gap-2 text-[12px] font-semibold text-[#2d353c]">
            Show
            <select value={perPage} onChange={e => { setPerPage(Number(e.target.value)); setPage(1); }} className="h-[30px] w-[90px] px-2 border border-[#dadce0] rounded-[4px] text-[14px] text-[#2d353c] outline-none">
              <option value={5}>5</option><option value={10}>10</option><option value={25}>25</option>
            </select>
            entries
          </span>
          <div className="flex rounded-[6px] overflow-hidden border border-[#2d353c] bg-[#6d757d]">
            {toolbar.map(([label, icon], i) => (
              <button key={label} onClick={() => act(label)} className={`flex items-center gap-1 h-[30px] px-2.5 text-[10.5px] font-semibold text-white hover:bg-[#5a6168] ${i ? "border-l border-[#2d353c]" : ""}`}>
                <img src={icon} alt="" width={16} height={16} className={`${label === "Refrescar" && refreshing ? "animate-spin" : ""}`} />{label}
              </button>
            ))}
          </div>
          {checked.size > 0 && <span className="text-[12px] text-[#1a73e8] font-semibold">{plural(checked.size, "nota")} seleccionada{checked.size === 1 ? "" : "s"}</span>}
        </div>

        {/* Table */}
        <div className={`px-6 overflow-auto min-h-0 flex-1 transition-opacity ${refreshing ? "opacity-40" : ""}`}>
          <table className="w-full border-collapse">
            <thead className="sticky top-0 bg-white z-10 border-b border-[#dadce0]">
              <tr>
                <th className="w-10 px-2"><input type="checkbox" checked={allOnPage} onChange={() => setChecked(s => { const n = new Set(s); pageRows.filter(r => !alreadyAdded.includes(r.id)).forEach(r => (allOnPage ? n.delete(r.id) : n.add(r.id))); return n; })} className="w-4 h-4 accent-[#1a73e8]" /></th>
                <Th k="id">ID</Th>
                <Th k="title">Título</Th>
                <Th k="ts">Fecha</Th>
                {show("user") && <Th k="user">Usuario</Th>}
                {show("tipo") && <Th k="tipo">Tipo</Th>}
                {show("fase") && <Th k="fase">Fase</Th>}
                {show("activo") && <Th k="activo">Estatus</Th>}
                {show("seo") && <Th k="seo">SEO</Th>}
                {show("ux") && <Th k="ux">UX</Th>}
                <th className="w-10 px-2 relative" data-menu>
                  <button onClick={() => setColsOpen(o => !o)} title="Columnas" className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#f1f3f4]"><img src={icColumnas} alt="" width={18} height={18} /></button>
                  {colsOpen && (
                    <div className="absolute right-0 top-full mt-1 w-[170px] bg-white border border-[#dadce0] rounded-[6px] shadow-lg py-2 z-30 text-left animate-in fade-in slide-in-from-top-1">
                      <p className="px-3 pb-1 text-[11px] font-semibold text-[#6d757d]">Columnas visibles</p>
                      {COLS.map(([c, l]) => (
                        <label key={c} className="flex items-center gap-2 px-3 h-8 text-[12px] font-normal text-[#2d353c] hover:bg-[#f5f5f5] cursor-pointer">
                          <input type="checkbox" checked={show(c)} onChange={() => setHidden(h => { const n = new Set(h); if (n.has(c)) n.delete(c); else n.add(c); return n; })} className="accent-[#1a73e8]" />{l}
                        </label>
                      ))}
                    </div>
                  )}
                </th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map(r => {
                const added = alreadyAdded.includes(r.id);
                return (
                  <tr key={r.id} onClick={() => !added && toggle(r.id)} className={`border-b border-[#e5e7eb] text-[12px] text-[#2d353c] transition-colors duration-500 ${added ? "opacity-50" : "cursor-pointer hover:bg-[#f8fbff]"} ${flash.has(r.id) ? "bg-[#e6f4ea]" : checked.has(r.id) ? "bg-[#f0f6ff]" : ""}`}>
                    <td className="px-2 py-3"><input type="checkbox" disabled={added} checked={added || checked.has(r.id)} onChange={() => toggle(r.id)} onClick={e => e.stopPropagation()} className="w-4 h-4 accent-[#1a73e8]" /></td>
                    <td className="px-2">{r.id}</td>
                    <td className="px-2 max-w-[230px] truncate" title={r.title}>{r.title}{added && <span className="ml-1 text-[10px] text-[#1e8e3e]">· agregada</span>}</td>
                    <td className="px-2 whitespace-nowrap">{r.date}</td>
                    {show("user") && <td className="px-2 max-w-[150px] truncate">{r.user}</td>}
                    {show("tipo") && <td className="px-2">{r.tipo}</td>}
                    {show("fase") && <td className="px-2"><span className={`inline-block w-[68px] text-center py-1.5 rounded-[4px] text-[10.5px] font-semibold text-[#2d353c] ${r.fase === "Liberado" ? "bg-[#32a932]" : "bg-[#f59c1a]"}`}>{r.fase}</span></td>}
                    {show("activo") && <td className="px-2"><img src={r.activo ? icActivo : icInactivo} alt={r.activo ? "Activo" : "Inactivo"} width={20} height={20} className="mx-auto" /></td>}
                    {show("seo") && <td className="px-2 whitespace-nowrap"><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#00acac] mr-1" />{r.seo.toFixed(1)}</td>}
                    {show("ux") && <td className="px-2 whitespace-nowrap"><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#f59c1a] mr-1" />{r.ux.toFixed(1)}</td>}
                    <td className="px-2 relative" data-menu onClick={e => e.stopPropagation()}>
                      <button onClick={() => setRowMenu(m => (m === r.id ? null : r.id))} title="Acciones" className={`w-7 h-7 flex items-center justify-center rounded ${rowMenu === r.id ? "bg-[#e8f0fe]" : "hover:bg-[#f1f3f4]"}`}>
                        <svg width="4" height="16" viewBox="0 0 4 16"><circle cx="2" cy="2" r="1.6" fill="#5f6368" /><circle cx="2" cy="8" r="1.6" fill="#5f6368" /><circle cx="2" cy="14" r="1.6" fill="#5f6368" /></svg>
                      </button>
                      {rowMenu === r.id && (
                        <div className="absolute right-2 top-full mt-1 w-[190px] bg-white border border-[#dadce0] rounded-[6px] shadow-lg py-1.5 z-30 animate-in fade-in slide-in-from-top-1">
                          {[
                            [added ? "Ya está en relacionados" : "Agregar a relacionados", () => !added && onAccept([r])],
                            ["Ver nota", () => notify(`Abriendo “${r.title.slice(0, 32)}…”`)],
                            [r.activo ? "Desactivar" : "Activar", () => act(r.activo ? "Desactivar" : "Activar", r.id)],
                            ["Guardar y Publicar", () => act("Guardar y Publicar", r.id)],
                            ["Copiar ID", () => { navigator.clipboard?.writeText(r.id).catch(() => {}); notify(`ID ${r.id} copiado`); }],
                            ["Borrar", () => act("Borrar", r.id)],
                          ].map(([label, fn]) => (
                            <button key={label as string} onClick={() => { (fn as () => void)(); setRowMenu(null); }} className={`w-full text-left px-4 h-8 text-[12px] hover:bg-[#f5f5f5] ${label === "Borrar" ? "text-[#d93025]" : added && label === "Ya está en relacionados" ? "text-[#9aa0a6]" : "text-[#2d353c]"}`}>
                              {label as string}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {pageRows.length === 0 && <tr><td colSpan={11} className="py-10 text-center text-[13px] text-[#9aa0a6]">No hay notas que coincidan con la búsqueda.</td></tr>}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between bg-[#f8f9fa] px-7 py-4 mt-2 shrink-0">
          <span className="text-[12px] font-semibold text-[#2d353c]">
            {rows.length ? `Showing ${(current - 1) * perPage + 1} to ${Math.min(current * perPage, rows.length)} of ${rows.length} entries` : "Sin resultados"}
          </span>
          <div className="flex gap-2">
            <button onClick={() => setPage(current - 1)} disabled={current === 1} className="w-9 h-9 rounded-[4px] border border-[#dadce0] text-[#5f6368] disabled:bg-[#e9ecef] disabled:text-[#adb5bd]">«</button>
            {Array.from({ length: pages }).map((_, i) => (
              <button key={i} onClick={() => setPage(i + 1)} className={`w-9 h-9 rounded-[4px] text-[12px] font-semibold ${current === i + 1 ? "bg-[#0078ff] text-white" : "border border-[#dadce0] text-[#2d353c] hover:bg-[#f5f5f5]"}`}>{i + 1}</button>
            ))}
            <button onClick={() => setPage(current + 1)} disabled={current === pages} className="w-9 h-9 rounded-[4px] border border-[#dadce0] text-[#5f6368] disabled:bg-[#e9ecef] disabled:text-[#adb5bd]">»</button>
          </div>
        </div>

        <div className="flex justify-center py-6 shrink-0">
          <button
            onClick={() => onAccept(data.filter(a => checked.has(a.id)))}
            disabled={!checked.size}
            className={`h-9 px-4 rounded-[4px] text-[12px] font-semibold text-white ${checked.size ? "bg-[#348fe2] hover:bg-[#1a73e8]" : "bg-[#a8c7fa] cursor-not-allowed"}`}
          >Aceptar{checked.size ? ` (${checked.size})` : ""}</button>
        </div>

        {toast && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-20 bg-[#2d353c] text-white text-[12px] px-4 py-2 rounded-[6px] shadow-lg animate-in fade-in slide-in-from-bottom-2">{toast}</div>
        )}
      </div>
    </div>
  );
}

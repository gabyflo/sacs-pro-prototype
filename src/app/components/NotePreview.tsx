import type { Article, Block, GalleryPhoto, NoteFile, NoteImage, Video } from "../noteData";
import { VideoPlayer } from "./VideoPlayer";
import { FileBadge } from "./ImageUploadModal";
import { CroppedImage } from "./CroppedImage";
import { GalleryView, parseGallery } from "./GalleryBlock";

export type PreviewMode = "web" | "movil";

// Clean, reader-facing view of the note with a provisional site header.
// Shown full-screen over the editor; "Regresar al editor" closes it.

const NAV = ["Inicio", "Nacionales", "Mundo", "Economía", "Tecnología", "Deportes", "Opinión"];

function Logo({ small }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-2 select-none">
      <div className={`${small ? "w-7 h-7 text-[13px]" : "w-9 h-9 text-[16px]"} rounded-[6px] bg-[#1f2937] text-white font-bold flex items-center justify-center`}>S</div>
      <span className={`${small ? "text-[17px]" : "text-[22px]"} font-['Georgia',serif] font-bold text-[#1f2937] tracking-tight`}>El Sitio</span>
    </div>
  );
}

function Article({ title, subtitle, blocks, mobile, noteImage, noteFiles = [], gallery = [], related = [], video = null }: { title: string; subtitle: string; blocks: Block[]; mobile?: boolean; noteImage?: NoteImage | null; noteFiles?: NoteFile[]; gallery?: GalleryPhoto[]; related?: Article[]; video?: Video | null }) {
  return (
    <article className={`${mobile ? "px-5 py-6" : "max-w-[720px] mx-auto px-6 py-12"} font-['Roboto',sans-serif] text-[#1f2937]`}>
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#4285f4]">Tecnología</p>
      <h1 className={`${mobile ? "text-[26px]" : "text-[42px]"} mt-2 font-['Georgia',serif] font-bold leading-[1.15]`}>
        {title || "Título de la nota"}
      </h1>
      {subtitle && <p className={`${mobile ? "text-[17px]" : "text-[21px]"} mt-3 text-[#4b5563] leading-[1.4]`}>{subtitle}</p>}
      <div className="mt-5 pb-5 border-b border-[#e5e7eb] flex items-center gap-3 text-[13px] text-[#6b7280]">
        <div className="w-8 h-8 rounded-full bg-[#4285f4] text-white text-[12px] font-medium flex items-center justify-center">GC</div>
        <div>
          <div className="text-[#1f2937] font-medium">Por Genive Contreras</div>
          <div>30 de noviembre de 2026 · 4 min de lectura</div>
        </div>
      </div>

      {noteImage && (
        <figure className={mobile ? "mt-5 -mx-5" : "mt-6"}>
          <CroppedImage img={noteImage} width={mobile ? 366 : 672} className={mobile ? "" : "rounded-[4px]"} />
          {(noteImage.caption || noteImage.author) && (
            <figcaption className={`${mobile ? "px-5" : ""} mt-2 text-[13px] text-[#6b7280] leading-snug`}>
              {noteImage.caption}{noteImage.author && <span className="text-[#9aa0a6]"> · Foto: {noteImage.author}</span>}
            </figcaption>
          )}
        </figure>
      )}

      <div className={`${mobile ? "text-[16px]" : "text-[18px]"} mt-6 leading-[1.7] text-[#2d353c]`}>
        {blocks.length === 0 && <p className="text-[#9aa0a6] italic">La nota aún no tiene contenido.</p>}
        {blocks.map(b => {
          if (b.type === "image") {
            const gallery = parseGallery(b.content);
            if (!gallery) return null;
            return (
              <div key={b.id} className={mobile ? "my-6" : "my-8"}>
                <GalleryView gallery={gallery} mobile={mobile} />
              </div>
            );
          }
          if (!b.content.replace(/<[^>]+>/g, "").trim()) return null;
          // Paragraph HTML comes from the editor itself (bold/italic/links).
          return <p key={b.id} className="mb-5 [&_strong]:font-semibold [&_strong]:text-[#111827]" dangerouslySetInnerHTML={{ __html: b.content }} />;
        })}
      </div>
      {video && (
        <section className={mobile ? "mt-8 -mx-5" : "mt-10"}>
          <VideoPlayer video={video} />
          <p className={`${mobile ? "px-5" : ""} mt-2 text-[13px] text-[#6b7280]`}>{video.title}</p>
        </section>
      )}

      {gallery.length > 0 && (
        <section className={mobile ? "mt-8" : "mt-10"}>
          <GalleryView
            mobile={mobile}
            gallery={{ title: "Galería", summary: `${gallery.length} ${gallery.length === 1 ? "foto" : "fotos"}`, type: "carrousel", size: "completo", photos: gallery.map(g => ({ id: g.id, src: g.src, fileName: g.fileName, fileSize: g.fileSize, author: g.author, caption: g.caption, tags: g.tags })) }}
          />
        </section>
      )}

      {noteFiles.length > 0 && (
        <section className="mt-8 pt-6 border-t border-[#e5e7eb] flex flex-col gap-4">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">Documentos</p>
          {noteFiles.map(f =>
            f.display === "enlace" ? (
              <p key={f.id} className="text-[16px] text-[#2d353c]">Consulta el documento completo: <a href={f.src} target="_blank" rel="noreferrer" className="text-[#1a73e8] underline">{f.name}</a> <span className="text-[13px] text-[#9aa0a6]">({f.ext.toUpperCase()}, {f.size})</span></p>
            ) : f.display === "visor" ? (
              <div key={f.id} className="border border-[#e5e7eb] rounded-[6px] overflow-hidden">
                <div className="flex items-center gap-2 px-3 h-10 bg-[#f8f9fa] text-[13px] text-[#2d353c]"><FileBadge ext={f.ext} size={14} />{f.name}</div>
                <iframe title={f.name} src={f.src} className={`w-full ${mobile ? "h-[260px]" : "h-[380px]"}`} />
              </div>
            ) : (
              <a key={f.id} href={f.src} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 rounded-[6px] border border-[#e5e7eb] hover:border-[#4285f4] hover:bg-[#f8fbff] transition-colors">
                <FileBadge ext={f.ext} size={26} />
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-medium text-[#1f2937] truncate">{f.name}</span>
                  <span className="block text-[12px] text-[#6b7280]">{f.ext.toUpperCase()} · {f.size}</span>
                </span>
                <span className="text-[13px] font-medium text-[#1a73e8]">Descargar</span>
              </a>
            )
          )}
        </section>
      )}
      {related.length > 0 && (
        <section className="mt-10 pt-6 border-t-2 border-[#1f2937]">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#1f2937] mb-3">Te puede interesar</p>
          <ul className={mobile ? "flex flex-col" : "grid grid-cols-2 gap-x-8"}>
            {related.map(r => (
              <li key={r.id} className="py-3 border-b border-[#e5e7eb]">
                <span className="block text-[11px] uppercase tracking-wide text-[#4285f4]">{r.section}</span>
                <a className="block text-[15px] font-['Georgia',serif] font-bold text-[#1f2937] leading-snug hover:underline cursor-pointer">{r.title}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export default function NotePreview({ mode, onModeChange, onClose, title, subtitle, blocks, noteImage, noteFiles, gallery, related, video }: {
  mode: PreviewMode;
  onModeChange: (m: PreviewMode) => void;
  onClose: () => void;
  title: string;
  subtitle: string;
  blocks: Block[];
  noteImage?: NoteImage | null;
  noteFiles?: NoteFile[];
  gallery?: GalleryPhoto[];
  related?: Article[];
  video?: Video | null;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#f1f3f4] animate-in fade-in duration-200">
      {/* Preview toolbar */}
      <div className="h-[52px] shrink-0 bg-[#1f2937] text-white flex items-center justify-between px-4 font-['Roboto',sans-serif]">
        <button onClick={onClose} className="flex items-center gap-2 h-9 px-3 rounded-[6px] bg-white/10 hover:bg-white/20 text-[13px] font-medium transition-colors">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Regresar al editor
        </button>
        <span className="text-[13px] text-white/70">Vista previa</span>
        <div className="flex items-center bg-white/10 rounded-[6px] p-0.5 text-[13px]">
          {(["web", "movil"] as const).map(m => (
            <button
              key={m}
              onClick={() => onModeChange(m)}
              className={`h-8 px-3 rounded-[5px] transition-colors ${mode === m ? "bg-white text-[#1f2937] font-medium" : "text-white/80 hover:text-white"}`}
            >
              {m === "web" ? "Web" : "Móvil"}
            </button>
          ))}
        </div>
      </div>

      {mode === "web" ? (
        <div className="flex-1 overflow-y-auto bg-white">
          {/* Provisional site header */}
          <header className="sticky top-0 z-10 bg-white border-b border-[#e5e7eb]">
            <div className="max-w-[1100px] mx-auto px-6 h-[64px] flex items-center justify-between">
              <Logo />
              <nav className="flex items-center gap-6 text-[14px] text-[#374151] font-['Roboto',sans-serif]">
                {NAV.map((n, i) => <a key={n} className={`cursor-pointer hover:text-[#4285f4] ${i === 4 ? "text-[#4285f4] font-medium" : ""}`}>{n}</a>)}
              </nav>
              <button className="h-9 px-4 rounded-full bg-[#1f2937] text-white text-[13px] font-medium">Suscríbete</button>
            </div>
          </header>
          <Article title={title} subtitle={subtitle} blocks={blocks} noteImage={noteImage} noteFiles={noteFiles} gallery={gallery} related={related} video={video} />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto flex justify-center py-8">
          {/* Phone frame */}
          <div className="w-[390px] h-[780px] shrink-0 rounded-[44px] bg-[#111] p-3 shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
            <div className="w-full h-full rounded-[34px] bg-white overflow-hidden flex flex-col">
              <div className="h-7 shrink-0 flex items-center justify-between px-6 text-[12px] font-semibold text-[#111]">
                <span>9:41</span>
                <span className="w-24 h-5 rounded-full bg-[#111]" />
                <span>100%</span>
              </div>
              <header className="h-[52px] shrink-0 border-b border-[#e5e7eb] flex items-center justify-between px-4">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M4 12h16M4 17h16" stroke="#1f2937" strokeWidth="1.8" strokeLinecap="round" /></svg>
                <Logo small />
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="6.5" stroke="#1f2937" strokeWidth="1.8" /><path d="M16 16l4 4" stroke="#1f2937" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </header>
              <div className="flex-1 overflow-y-auto">
                <Article title={title} subtitle={subtitle} blocks={blocks} noteImage={noteImage} noteFiles={noteFiles} gallery={gallery} related={related} video={video} mobile />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

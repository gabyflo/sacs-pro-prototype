import { IMAGE_SIZES, type NoteImage } from "../noteData";

// Geometry shared by the "Editar Imagen" crop tool and every place that shows the result.
// All numbers are in natural pixels of the rotated image (W × H).
export function cropGeometry(img: Pick<NoteImage, "naturalWidth" | "naturalHeight" | "rotation" | "size" | "focus">) {
  const turned = img.rotation % 180 !== 0;
  const W = turned ? img.naturalHeight : img.naturalWidth;
  const H = turned ? img.naturalWidth : img.naturalHeight;
  const ratio = IMAGE_SIZES[img.size].ratio ?? W / H;
  const fw = W / H > ratio ? H * ratio : W;
  const fh = fw / ratio;
  const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max);
  const fx = clamp(img.focus.x * W - fw / 2, W - fw);
  const fy = clamp(img.focus.y * H - fh / 2, H - fh);
  return { W, H, fw, fh, fx, fy, ratio };
}

// The whole image, rotated, drawn at `scale` (natural px → screen px).
export function RotatedImage({ img, scale }: { img: Pick<NoteImage, "src" | "naturalWidth" | "naturalHeight" | "rotation">; scale: number }) {
  const turned = img.rotation % 180 !== 0;
  const W = (turned ? img.naturalHeight : img.naturalWidth) * scale;
  const H = (turned ? img.naturalWidth : img.naturalHeight) * scale;
  return (
    <div className="relative" style={{ width: W, height: H }}>
      <img
        src={img.src}
        alt=""
        draggable={false}
        className="absolute left-1/2 top-1/2 max-w-none select-none transition-transform duration-300"
        style={{ width: img.naturalWidth * scale, height: img.naturalHeight * scale, transform: `translate(-50%, -50%) rotate(${img.rotation}deg)` }}
      />
    </div>
  );
}

// The final crop at a given display width (used in the tab and in the reader preview).
export function CroppedImage({ img, width, className = "" }: { img: NoteImage; width: number; className?: string }) {
  const g = cropGeometry(img);
  const s = width / g.fw;
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ width, height: g.fh * s }}>
      <div className="absolute" style={{ left: -g.fx * s, top: -g.fy * s }}>
        <RotatedImage img={img} scale={s} />
      </div>
      {img.watermark && (
        <span className="absolute right-2 bottom-2 px-2 py-0.5 rounded bg-black/40 text-white text-[11px] font-semibold tracking-wide">
          {img.watermark}
        </span>
      )}
    </div>
  );
}

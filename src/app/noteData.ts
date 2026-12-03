// Note content model shared by the editor and the preview.

export type BlockType = "paragraph" | "image" | "code" | "quote" | "insert" | "numbered-list" | "bullet-list" | "chronology" | "video" | "attachment";

export interface Block {
  id: string;
  type: BlockType;
  content: string;
  demo?: "auto" | "prefill"; // image block filled by script: "auto" = full demo, "prefill" = user-inserted
}

export const INITIAL_BLOCKS: Block[] = [
  { id: "b1",  type: "paragraph", content: "<strong>El cambio ya no es una tendencia, es la norma</strong>" },
  { id: "b2",  type: "paragraph", content: "El trabajo remoto dejó de ser una excepción para convertirse en la norma en buena parte de las industrias tecnológicas. Sin embargo, no todos los equipos logran los mismos resultados. Un estudio reciente identificó cinco hábitos clave que diferencian a los equipos de alto rendimiento de aquellos que siguen luchando contra la desorganización y el agotamiento por videollamadas." },
  { id: "b3",  type: "paragraph", content: "<strong>1. Bloques de tiempo sin reuniones</strong>" },
  { id: "b4",  type: "paragraph", content: "Los equipos más productivos reservan al menos dos bloques diarios de trabajo profundo, sin interrupciones ni notificaciones. Esto permite avanzar en tareas complejas sin el costo cognitivo de cambiar constantemente de contexto." },
  { id: "b5",  type: "paragraph", content: "<strong>2. Documentación asíncrona por defecto</strong>" },
  { id: "b6",  type: "paragraph", content: "En lugar de depender de reuniones para transmitir información, estos equipos documentan decisiones, procesos y actualizaciones en espacios compartidos. Cualquier persona puede ponerse al día sin necesidad de agendar una llamada." },
  { id: "b7",  type: "paragraph", content: "<strong>3. Checkpoints semanales breves</strong>" },
  { id: "b8",  type: "paragraph", content: "No se trata de eliminar las reuniones, sino de hacerlas más eficientes. Un checkpoint de 15 minutos una vez por semana suele ser suficiente para alinear prioridades sin consumir horas productivas." },
  { id: "b9",  type: "paragraph", content: "<strong>4. Límites claros de disponibilidad</strong>" },
  { id: "b10", type: "paragraph", content: "Definir horarios de conexión y desconexión —y respetarlos— reduce el agotamiento y mejora la calidad del trabajo entregado. Los equipos de alto rendimiento normalizan decir \"fuera de horario\" sin culpa." },
  { id: "b11", type: "paragraph", content: "<strong>5. Herramientas compartidas de seguimiento</strong>" },
  { id: "b12", type: "paragraph", content: "El uso de tableros visibles para todo el equipo elimina la necesidad de preguntar constantemente \"¿cómo va esto?\" y da visibilidad real del progreso de cada persona." },
  { id: "b13", type: "paragraph", content: "<strong>Resultados medibles</strong>" },
  { id: "b14", type: "paragraph", content: "Los equipos que adoptaron al menos tres de estas prácticas reportaron una mejora del 30% en cumplimiento de plazos durante los últimos seis meses, junto con una reducción notable en el número de reuniones semanales. El dato más interesante: la satisfacción laboral también subió, sugiriendo que estos hábitos no solo mejoran los números, sino también la experiencia diaria del equipo." },
];

// ── Main image of the note ("Imagen de la Nota" tab) ──────────────────────────

export type ImageSize = "original" | "nota" | "media" | "portada";

// Output sizes from the "Editar Imagen" Figma screens (width / height ratio).
export const IMAGE_SIZES: Record<ImageSize, { label: string; ratio: number | null }> = {
  original: { label: "Original", ratio: null },
  nota: { label: "Nota: 546 x 350", ratio: 546 / 350 },
  media: { label: "Media Portada: 614 x 576", ratio: 614 / 576 },
  portada: { label: "Portada Completa: 1228 x 819", ratio: 1228 / 819 },
};

export interface NoteImage {
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  fileName: string;
  fileSize: string;
  url: string;
  tipo: string;
  author: string;
  caption: string;
  tags: string;
  size: ImageSize;
  watermark: string;
  rotation: 0 | 90 | 180 | 270;
  focus: { x: number; y: number }; // crop center, 0–1 of the rotated image
}

// ── Attached files ("Archivo" tab) ─────────────────────────────────────────────

export interface NoteFile {
  id: string;
  src: string;          // object URL (or bundled demo file) used by "Abrir"
  originalName: string; // "Nombre Original del Archivo"
  name: string;         // "Nombre del Archivo" (editable)
  path: string;         // "Ruta del Archivo"
  size: string;
  ext: string;
  display: "enlace" | "boton" | "visor"; // how the file appears in the published note
}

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

// ── Note gallery ("Galería" tab) ──────────────────────────────────────────────

// Each gallery photo carries the same editable data as the main image (crop, rotation, size).
export type GalleryPhoto = NoteImage & { id: string };

// ── Related content ("Contenido Relacionado" tab) ──────────────────────────────

export interface Article {
  id: string;
  title: string;
  date: string;      // display, e.g. "Noviembre 28, 2026 | 10:15 A.M."
  ts: number;        // for sorting
  user: string;
  section: "Tecnología" | "Economía" | "Nacional" | "Mundo" | "Estilo de vida";
  tipo: "SACS" | "Print";
  fase: "Edición" | "Liberado";
  activo: boolean;
  seo: number;
  ux: number;
}

const TITLES: [string, Article["section"]][] = [
  ["Cómo organizar reuniones remotas que sí terminan a tiempo", "Tecnología"],
  ["Las herramientas de colaboración que más crecieron en 2026", "Tecnología"],
  ["Trabajo híbrido: qué piden los empleados y qué ofrecen las empresas", "Economía"],
  ["Cinco señales de agotamiento digital y cómo evitarlo", "Estilo de vida"],
  ["El auge de los espacios de coworking fuera de las capitales", "Economía"],
  ["Semana laboral de cuatro días: resultados del primer año", "Mundo"],
  ["Documentar en lugar de reunirse: la nueva regla de los equipos ágiles", "Tecnología"],
  ["¿Cuánto ahorra una empresa con equipos distribuidos?", "Economía"],
  ["Guía práctica para desconectarse al terminar la jornada", "Estilo de vida"],
  ["Nómadas digitales: los destinos favoritos de este año", "Mundo"],
  ["Ciberseguridad en casa: lo básico para el trabajo remoto", "Tecnología"],
  ["La productividad no se mide en horas conectadas, según estudio", "Nacional"],
  ["Gobierno impulsa programa de teletrabajo en el sector público", "Nacional"],
  ["Pausas activas: ejercicios de cinco minutos frente a la pantalla", "Estilo de vida"],
  ["Inteligencia artificial para resumir correos y reuniones", "Tecnología"],
  ["Contratar talento en otros países: lo que debes saber", "Economía"],
  ["El rol del líder en un equipo que nunca se ve en persona", "Mundo"],
  ["Conectividad rural: el reto pendiente del trabajo remoto", "Nacional"],
  ["Ergonomía: cómo armar un escritorio saludable en casa", "Estilo de vida"],
  ["Tableros visibles: la herramienta favorita de los equipos remotos", "Tecnología"],
  ["Encuesta: siete de cada diez prefieren modalidad híbrida", "Nacional"],
  ["Husos horarios: cómo coordinar equipos en tres continentes", "Mundo"],
  ["Bienestar laboral: las empresas que ya miden el agotamiento", "Economía"],
  ["Checkpoints semanales: la reunión de 15 minutos que lo cambia todo", "Tecnología"],
];
const USERS = ["ana.morales@elsitio.com", "luis.pena@elsitio.com", "genive.contreras@elsitio.com", "carla.rios@elsitio.com"];
const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

export const ARTICLES: Article[] = TITLES.map(([title, section], i) => {
  const d = new Date(2026, 10, 29 - i, 9 + ((i * 3) % 9), (i * 17) % 60);
  const h = d.getHours() % 12 || 12;
  return {
    id: String(2291780 - i * 7),
    title,
    date: `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} | ${String(h).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "A.M." : "P.M."}`,
    ts: d.getTime(),
    user: USERS[i % USERS.length],
    section,
    tipo: i % 3 === 1 ? "Print" : "SACS",
    fase: i % 2 ? "Liberado" : "Edición",
    activo: i % 4 !== 1,
    seo: Math.round((7 + ((i * 7) % 30) / 10) * 10) / 10,
    ux: Math.round((6 + ((i * 11) % 40) / 10) * 10) / 10,
  };
});

// ── Video ("Video" tab) ────────────────────────────────────────────────────────

export interface Video {
  id: string;        // JWPlayer media id
  title: string;
  date: string;
  ts: number;
  duration: number;  // seconds
  poster: "callejon" | "calle" | "bosque" | "pradera";
}

const VIDEO_DATA: [string, string, number, Video["poster"]][] = [
  ["Xk7Qa2Lm", "Cómo trabajan los equipos remotos más productivos", 214, "calle"],
  ["Rp4Tz9Wc", "Bloques sin reuniones: una semana con un equipo distribuido", 187, "bosque"],
  ["Hn2Vb8Ye", "Documentación asíncrona explicada en tres minutos", 176, "callejon"],
  ["Qd6Ms1Uf", "Así es un checkpoint semanal de 15 minutos", 132, "pradera"],
  ["Lw3Kc7Za", "Entrevista: el futuro del trabajo híbrido", 402, "calle"],
  ["Gt9Ex5Nb", "Tu escritorio en casa: guía de ergonomía", 245, "callejon"],
  ["Uy1Hr4Pd", "Límites de disponibilidad: cómo desconectarse", 198, "bosque"],
  ["Fz8Jo2Ks", "Herramientas para tableros compartidos", 167, "pradera"],
];

export const VIDEOS: Video[] = VIDEO_DATA.map(([id, title, duration, poster], i) => {
  const d = new Date(2026, 10, 28 - i * 2, 10 + i, (i * 13) % 60);
  const h = d.getHours() % 12 || 12;
  return { id, title, duration, poster, ts: d.getTime(), date: `Noviembre ${d.getDate()}, 2026 | ${String(h).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "A.M." : "P.M."}` };
});

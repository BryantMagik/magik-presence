import type { Activity, EditorState } from './types.js';
import { ICONO_GENERICO, iconForLanguage } from './languages.js';

const MAX = 128;

function truncate(text: string): string {
  return text.length > MAX ? text.slice(0, MAX - 1) + '…' : text;
}

function normalize(path: string): string {
  return path.toLowerCase().replace(/\\/g, '/').replace(/\/+$/, '');
}

// Una ruta está oculta si ella o cualquiera de sus carpetas superiores coincide con una entrada,
// ya sea por ruta completa o por nombre de carpeta. Así se cubren subcarpetas, la carpeta padre
// abierta como proyecto y archivos sueltos.
export function isHiddenProject(path: string | undefined, hidden: string[]): boolean {
  if (!path) return false;
  const entries = hidden.map(normalize).filter((e) => e !== '');
  if (entries.length === 0) return false;
  const parts = normalize(path).split('/');
  for (let i = parts.length; i > 0; i--) {
    const full = parts.slice(0, i).join('/');
    const folder = parts[i - 1];
    if (entries.some((e) => e === full || e === folder)) return true;
  }
  return false;
}

export function buildActivity(s: EditorState, hidden: string[]): Activity {
  const oculto = isHiddenProject(s.filePath, hidden) || isHiddenProject(s.projectPath, hidden);
  const verbo = s.debugging ? 'Depurando' : 'Editando';

  let details: string;
  if (s.idle) details = 'Inactivo';
  else if (!s.fileName) details = 'Explorando archivos';
  else if (oculto) details = `${verbo} un archivo`;
  else details = `${verbo} ${s.fileName}`;

  const icono = s.fileName ? iconForLanguage(s.languageId) : ICONO_GENERICO;
  const largeText = icono === ICONO_GENERICO ? ICONO_GENERICO.nombre : `Programando en ${icono.nombre}`;

  const small = s.idle
    ? { image: 'inactivo', text: 'Inactivo' }
    : s.debugging
      ? { image: 'depurando', text: 'Depurando' }
      : { image: 'editando', text: 'Editando' };

  const activity: Activity = {
    details: truncate(details),
    timestamps: { start: s.startTimestamp },
    assets: {
      large_image: icono.key,
      large_text: truncate(largeText),
      small_image: small.image,
      small_text: small.text,
    },
  };
  if (oculto) activity.state = 'Proyecto privado';
  else if (s.projectName) activity.state = truncate(`En ${s.projectName}`);
  return activity;
}

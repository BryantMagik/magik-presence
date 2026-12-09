import type { Activity, EditorState } from './types.js';
import { ICONO_GENERICO, iconForLanguage } from './languages.js';

const MAX = 128;

function truncate(text: string): string {
  return text.length > MAX ? text.slice(0, MAX - 1) + '…' : text;
}

function normalize(path: string): string {
  return path.toLowerCase().replace(/\\/g, '/').replace(/\/+$/, '');
}

// Una entrada oculta el proyecto si coincide con su ruta completa o con el nombre de su carpeta.
export function isHiddenProject(projectPath: string | undefined, hidden: string[]): boolean {
  if (!projectPath) return false;
  const full = normalize(projectPath);
  const folder = full.slice(full.lastIndexOf('/') + 1);
  return hidden.some((entry) => {
    const e = normalize(entry);
    return e !== '' && (e === full || e === folder);
  });
}

export function buildActivity(s: EditorState, hidden: string[]): Activity {
  const oculto = isHiddenProject(s.projectPath, hidden);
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

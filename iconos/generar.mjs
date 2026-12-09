// Genera los iconos de Discord: SVG en iconos/svg y PNG de 1024x1024 en iconos/png.
// Uso: node iconos/generar.mjs   (necesita Google Chrome instalado para pasar a PNG)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const svgDir = path.join(dir, 'svg');
const pngDir = path.join(dir, 'png');
fs.mkdirSync(svgDir, { recursive: true });
fs.mkdirSync(pngDir, { recursive: true });

const FONDO = '#16191F';
const S = 1024;

// Glifos de Lucide (https://lucide.dev, licencia ISC), en su caja original de 24x24.
const LUCIDE = {
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  pencil:
    '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  bug:
    '<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  container:
    '<path d="M22 7.7c0-.6-.4-1.2-.8-1.5l-6.3-3.9a1.72 1.72 0 0 0-1.7 0l-10.3 6c-.5.2-.9.8-.9 1.4v6.6c0 .5.4 1.2.8 1.5l6.3 3.9a1.72 1.72 0 0 0 1.7 0l10.3-6c.5-.3.9-1 .9-1.5Z"/><path d="M10 21.9V14L2.1 9.1"/><path d="m10 14 11.9-6.9"/><path d="M14 19.8v-8.1"/><path d="M18 17.5V9.4"/>',
};

function glifo(nombre, color, size, cx, cy, grosor = 2) {
  const k = size / 24;
  return `<g transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${k})" fill="none" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round" stroke-linejoin="round">${LUCIDE[nombre]}</g>`;
}

// Destello de cuatro puntas: la marca Magik en la esquina.
function destello(color) {
  const cx = 860, cy = 164, r = 72, w = 16;
  return `<path d="M${cx} ${cy - r} Q${cx + w} ${cy - w} ${cx + r} ${cy} Q${cx + w} ${cy + w} ${cx} ${cy + r} Q${cx - w} ${cy + w} ${cx - r} ${cy} Q${cx - w} ${cy - w} ${cx} ${cy - r}Z" fill="${color}" opacity="0.55"/>`;
}

const BARRA = 112;
const CENTRO_Y = (S - BARRA) / 2;

function iconoLenguaje({ texto, color, barra = color, glifo: g }) {
  let centro;
  if (g) {
    centro = glifo(g, color, 560, S / 2, CENTRO_Y, 2.2);
  } else {
    const tam = texto.length <= 2 ? 460 : texto.length === 3 ? 350 : 270;
    centro = `<text x="${S / 2}" y="${CENTRO_Y}" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI" font-weight="700" font-size="${tam}" letter-spacing="-8" fill="${color}">${texto}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
<rect width="${S}" height="${S}" fill="${FONDO}"/>
${destello(color)}
${centro}
<rect y="${S - BARRA}" width="${S}" height="${BARRA}" fill="${barra}"/>
</svg>`;
}

function iconoEstado({ color, glifo: g }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
<circle cx="${S / 2}" cy="${S / 2}" r="${S / 2}" fill="${color}"/>
${glifo(g, '#FFFFFF', 560, S / 2, S / 2, 2.4)}
</svg>`;
}

export const LENGUAJES = {
  typescript: { texto: 'TS', color: '#3178C6' },
  react: { texto: 'TSX', color: '#61DAFB' },
  javascript: { texto: 'JS', color: '#F7DF1E' },
  python: { texto: 'PY', color: '#FFD43B', barra: '#3776AB' },
  html: { texto: 'HTML', color: '#E34F26' },
  css: { texto: 'CSS', color: '#A86EF0' },
  json: { texto: '{}', color: '#F5A623' },
  markdown: { texto: 'MD', color: '#E6E6E6' },
  lua: { texto: 'LUA', color: '#5B7CFA' },
  rust: { texto: 'RS', color: '#DEA584' },
  sql: { texto: 'SQL', color: '#E8596F' },
  yaml: { texto: 'YML', color: '#A3E635' },
  terminal: { glifo: 'terminal', color: '#4ADE80' },
  docker: { glifo: 'container', color: '#2496ED' },
  codigo: { glifo: 'code', color: '#22D3A6' },
};

export const ESTADOS = {
  editando: { glifo: 'pencil', color: '#2EA043' },
  depurando: { glifo: 'bug', color: '#E5702A' },
  inactivo: { glifo: 'moon', color: '#6E7681' },
};

function chrome() {
  const candidatos = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  const ruta = candidatos.find((c) => fs.existsSync(c));
  if (!ruta) throw new Error('No encuentro Chrome ni Edge para convertir a PNG.');
  return ruta;
}

function aPng(svgPath, pngPath, size = S) {
  execFileSync(chrome(), [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--default-background-color=00000000',
    `--window-size=${size},${size}`,
    `--screenshot=${pngPath}`,
    pathToFileURL(svgPath).href,
  ], { stdio: 'ignore' });
}

const iconos = [
  ...Object.entries(LENGUAJES).map(([k, v]) => [k, iconoLenguaje(v)]),
  ...Object.entries(ESTADOS).map(([k, v]) => [k, iconoEstado(v)]),
];

for (const [nombre, svg] of iconos) {
  const svgPath = path.join(svgDir, `${nombre}.svg`);
  fs.writeFileSync(svgPath, svg);
  if (!process.argv.includes('--solo-svg')) aPng(svgPath, path.join(pngDir, `${nombre}.png`));
  console.log(nombre);
}

// Vista previa: todos los iconos y una tarjeta de perfil de ejemplo.
const tarjeta = (lang, estado, l1, l2) => `
<div class="card"><div class="label">JUGANDO A</div><div class="row">
<div class="pic"><img class="big" src="svg/${lang}.svg"><img class="small" src="svg/${estado}.svg"></div>
<div><div class="name">Visual Studio Code</div><div>${l1}</div><div>${l2}</div><div class="muted">01:23:45 transcurrido</div></div>
</div></div>`;
const preview = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{background:#313338;color:#dbdee1;font-family:'Segoe UI',sans-serif;margin:24px}
.grid{display:grid;grid-template-columns:repeat(7,120px);gap:16px;margin-bottom:28px}
.grid figure{margin:0;text-align:center;font-size:13px}
.grid img{width:96px;height:96px;border-radius:12px}
.grid img.estado{border-radius:50%}
.cards{display:flex;gap:16px;flex-wrap:wrap}
.card{background:#232428;border-radius:8px;padding:12px 16px;width:300px;font-size:14px;line-height:1.45}
.label{font-size:12px;font-weight:700;color:#b5bac1;margin-bottom:8px}
.row{display:flex;gap:12px;align-items:center}
.pic{position:relative;width:80px;height:80px;flex:none}
.big{width:80px;height:80px;border-radius:8px}
.small{position:absolute;right:-6px;bottom:-6px;width:28px;height:28px;border-radius:50%;border:3px solid #232428}
.name{font-weight:700;color:#f2f3f5}.muted{color:#b5bac1}
</style></head><body>
<div class="grid">${iconos.map(([n]) => `<figure><img class="${n in ESTADOS ? 'estado' : ''}" src="svg/${n}.svg"><figcaption>${n}</figcaption></figure>`).join('')}</div>
<div class="cards">
${tarjeta('typescript', 'editando', 'Editando main.ts', 'En as-del-hielo')}
${tarjeta('python', 'depurando', 'Depurando bot.py', 'En bot-Trading')}
${tarjeta('react', 'inactivo', 'Inactivo', 'En Portfolio-v1')}
${tarjeta('codigo', 'editando', 'Explorando archivos', 'En magik-presence')}
</div></body></html>`;
fs.writeFileSync(path.join(dir, 'vista-previa.html'), preview);

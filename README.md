# Magik Presence

Extensión de VS Code que muestra en tu estado de Discord lo que estás haciendo: archivo, proyecto, lenguaje, si editas o depuras y cuánto tiempo llevas. Todo en español, con el logo oficial de cada lenguaje.

No tiene dependencias en ejecución: habla directamente con la app de Discord de tu PC por su canal local y no envía nada a ningún otro sitio.

## 1. Crear la aplicación en Discord

1. Entra en [discord.com/developers/applications](https://discord.com/developers/applications) y pulsa **New Application**.
2. El nombre que le pongas es lo que se verá como «Jugando a …».
3. Copia el **Application ID** (es el Client ID).
4. En **Rich Presence → Art Assets**, sube tus iconos en PNG cuadrado (1024×1024 recomendado, mínimo 512×512) con estos nombres exactos:

| Asset | Para qué |
|---|---|
| `typescript` | TypeScript |
| `react` | TSX / JSX |
| `javascript` | JavaScript |
| `python` | Python |
| `html` | HTML |
| `css` | CSS / SCSS |
| `json` | JSON |
| `markdown` | Markdown |
| `lua` | Lua / Luau |
| `rust` | Rust |
| `sql` | SQL |
| `yaml` | YAML / TOML |
| `bash` | Bash |
| `powershell` | PowerShell |
| `docker` | Dockerfile / Docker Compose |
| `codigo` | Cualquier otro lenguaje o sin archivo abierto |
| `editando` | Icono pequeño: editando |
| `depurando` | Icono pequeño: depurando |
| `inactivo` | Icono pequeño: inactivo |

Discord puede tardar unos minutos en mostrar los iconos recién subidos.

Los iconos ya están hechos en `iconos/png/`. Llevan el logo oficial de cada lenguaje ([Devicon](https://github.com/devicons/devicon), en `iconos/logos/`) sobre el fondo oscuro, con los logos negros aclarados para que se lean; el `sql`, el genérico `codigo` y los de estado son propios, con glifos de [Lucide](https://lucide.dev). Sus fuentes SVG están en `iconos/svg/` y se regeneran con `node iconos/generar.mjs` (necesita Chrome). Puedes verlos todos en `iconos/vista-previa.html`.

Las licencias (MIT de Devicon, ISC de Lucide) y la nota sobre las marcas están en `iconos/LICENCIAS.md`.

## 2. Compilar e instalar

```bash
pnpm install
pnpm package
code --install-extension magik-presence-0.1.0.vsix
```

Recarga VS Code y pon tu Client ID en los ajustes.

## Ajustes

- `magikPresence.clientId`: el Client ID de tu aplicación de Discord.
- `magikPresence.proyectosOcultos`: proyectos que se muestran como «Proyecto privado», sin nombre de archivo. Acepta el nombre de la carpeta (`mi-proyecto`) o la ruta completa. También oculta sus subcarpetas, aunque abras la carpeta padre.

## Comando

- **Magik Presence: Pausar / Reanudar**: deja de mostrar tu actividad en todas las ventanas de VS Code. La pausa se mantiene aunque reinicies VS Code. También se activa al pulsar el indicador de la barra de estado.

## Añadir un lenguaje

Añade una línea en `src/presence/languages.ts` con el `languageId` de VS Code y el nombre del asset. Si Devicon tiene su logo, copia su `<nombre>-original.svg` a `iconos/logos/`, añade el lenguaje a `LENGUAJES` en `iconos/generar.mjs` con `logo` y su color, regenera y sube el PNG a tu aplicación de Discord.

## Desarrollo

```bash
pnpm test
```

## Licencia

El código está bajo licencia MIT (ver `LICENSE`). Los logos de los lenguajes y los glifos de Lucide tienen sus propias licencias, recogidas en `iconos/LICENCIAS.md`.

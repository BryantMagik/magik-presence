export interface LanguageIcon {
  key: string;
  nombre: string;
}

// languageId de VS Code -> nombre del asset subido a la aplicación de Discord.
const ICONOS: Record<string, LanguageIcon> = {
  typescript: { key: 'typescript', nombre: 'TypeScript' },
  typescriptreact: { key: 'react', nombre: 'React' },
  javascriptreact: { key: 'react', nombre: 'React' },
  javascript: { key: 'javascript', nombre: 'JavaScript' },
  python: { key: 'python', nombre: 'Python' },
  html: { key: 'html', nombre: 'HTML' },
  css: { key: 'css', nombre: 'CSS' },
  scss: { key: 'css', nombre: 'CSS' },
  json: { key: 'json', nombre: 'JSON' },
  jsonc: { key: 'json', nombre: 'JSON' },
  markdown: { key: 'markdown', nombre: 'Markdown' },
  lua: { key: 'lua', nombre: 'Lua' },
  luau: { key: 'lua', nombre: 'Lua' },
  rust: { key: 'rust', nombre: 'Rust' },
  sql: { key: 'sql', nombre: 'SQL' },
  yaml: { key: 'yaml', nombre: 'YAML' },
  toml: { key: 'yaml', nombre: 'TOML' },
  shellscript: { key: 'terminal', nombre: 'Bash' },
  powershell: { key: 'terminal', nombre: 'PowerShell' },
  dockerfile: { key: 'docker', nombre: 'Docker' },
  dockercompose: { key: 'docker', nombre: 'Docker Compose' },
};

export const ICONO_GENERICO: LanguageIcon = { key: 'codigo', nombre: 'Visual Studio Code' };

export function iconForLanguage(languageId: string | undefined): LanguageIcon {
  return (languageId && ICONOS[languageId]) || ICONO_GENERICO;
}

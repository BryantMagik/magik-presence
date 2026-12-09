import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildActivity, isHiddenProject } from '../src/presence/buildActivity.js';
import { iconForLanguage } from '../src/presence/languages.js';
import type { EditorState } from '../src/presence/types.js';

const base: EditorState = {
  fileName: 'main.ts',
  languageId: 'typescript',
  projectPath: 'F:\\MagikProjects\\as-del-hielo',
  projectName: 'as-del-hielo',
  debugging: false,
  idle: false,
  startTimestamp: 1000,
};

test('editando normal', () => {
  const a = buildActivity(base, []);
  assert.equal(a.details, 'Editando main.ts');
  assert.equal(a.state, 'En as-del-hielo');
  assert.deepEqual(a.assets, {
    large_image: 'typescript',
    large_text: 'Programando en TypeScript',
    small_image: 'editando',
    small_text: 'Editando',
  });
  assert.deepEqual(a.timestamps, { start: 1000 });
});

test('depurando', () => {
  const a = buildActivity({ ...base, debugging: true }, []);
  assert.equal(a.details, 'Depurando main.ts');
  assert.equal(a.assets?.small_image, 'depurando');
  assert.equal(a.assets?.small_text, 'Depurando');
});

test('inactivo gana a depurando', () => {
  const a = buildActivity({ ...base, idle: true, debugging: true }, []);
  assert.equal(a.details, 'Inactivo');
  assert.equal(a.assets?.small_image, 'inactivo');
  assert.equal(a.assets?.small_text, 'Inactivo');
});

test('sin archivo', () => {
  const a = buildActivity({ ...base, fileName: undefined, languageId: undefined }, []);
  assert.equal(a.details, 'Explorando archivos');
  assert.equal(a.assets?.large_image, 'codigo');
  assert.equal(a.assets?.large_text, 'Visual Studio Code');
});

test('sin proyecto', () => {
  const a = buildActivity({ ...base, projectPath: undefined, projectName: undefined }, []);
  assert.equal('state' in a, false);
});

test('tsx usa react', () => {
  assert.equal(iconForLanguage('typescriptreact').key, 'react');
  assert.equal(iconForLanguage('javascriptreact').key, 'react');
  assert.equal(iconForLanguage('luau').key, 'lua');
  assert.equal(iconForLanguage('go').key, 'codigo');
  assert.equal(iconForLanguage(undefined).key, 'codigo');
});

test('proyecto oculto', () => {
  const a = buildActivity(base, ['as-del-hielo']);
  assert.equal(a.details, 'Editando un archivo');
  assert.equal(a.state, 'Proyecto privado');
  const json = JSON.stringify(a);
  assert.ok(!json.includes('main.ts'));
  assert.ok(!json.includes('as-del-hielo'));
});

test('proyecto oculto depurando', () => {
  const a = buildActivity({ ...base, debugging: true }, ['as-del-hielo']);
  assert.equal(a.details, 'Depurando un archivo');
});

test('oculto con otra escritura', () => {
  const p = 'F:\\MagikProjects\\As-Del-Hielo';
  for (const x of ['F:\\MagikProjects\\as-del-hielo\\', 'f:/magikprojects/as-del-hielo', 'AS-DEL-HIELO']) {
    assert.equal(isHiddenProject(p, [x]), true, x);
  }
  assert.equal(isHiddenProject(p, ['del-hielo']), false);
  assert.equal(isHiddenProject(p, []), false);
  assert.equal(isHiddenProject(undefined, ['as-del-hielo']), false);
});

test('trunca textos largos', () => {
  const a = buildActivity({ ...base, fileName: 'x'.repeat(200) }, []);
  assert.equal(a.details?.length, 128);
  assert.ok(a.details?.endsWith('…'));
  const b = buildActivity({ ...base, projectName: 'p'.repeat(200) }, []);
  assert.equal(b.state?.length, 128);
});

test('oculto si se abre la carpeta padre', () => {
  const a = buildActivity(
    {
      ...base,
      filePath: 'F:\\MagikProjects\\as-del-hielo\\src\\main.ts',
      projectPath: 'F:\\MagikProjects',
      projectName: 'MagikProjects',
    },
    ['as-del-hielo'],
  );
  assert.equal(a.details, 'Editando un archivo');
  assert.equal(a.state, 'Proyecto privado');
  assert.ok(!JSON.stringify(a).includes('main.ts'));
});

test('oculto si se abre una subcarpeta del proyecto', () => {
  assert.equal(isHiddenProject('F:\\MagikProjects\\as-del-hielo\\src', ['as-del-hielo']), true);
  assert.equal(isHiddenProject('F:\\MagikProjects\\as-del-hielo\\src', ['F:\\MagikProjects\\as-del-hielo']), true);
});

test('oculto con archivo suelto sin proyecto', () => {
  const a = buildActivity(
    { ...base, filePath: 'F:\\MagikProjects\\as-del-hielo\\notas.md', projectPath: undefined, projectName: undefined },
    ['as-del-hielo'],
  );
  assert.equal(a.details, 'Editando un archivo');
  assert.equal(a.state, 'Proyecto privado');
});

test('un archivo fuera del proyecto oculto no se oculta', () => {
  const a = buildActivity(
    { ...base, filePath: 'F:\\MagikProjects\\magikrail\\main.ts', projectPath: 'F:\\MagikProjects\\magikrail', projectName: 'magikrail' },
    ['as-del-hielo'],
  );
  assert.equal(a.details, 'Editando main.ts');
});

test('iconos de los lenguajes añadidos', () => {
  const esperado: Record<string, [string, string]> = {
    rust: ['rust', 'Rust'],
    sql: ['sql', 'SQL'],
    yaml: ['yaml', 'YAML'],
    toml: ['yaml', 'TOML'],
    shellscript: ['terminal', 'Bash'],
    powershell: ['terminal', 'PowerShell'],
    dockerfile: ['docker', 'Docker'],
    dockercompose: ['docker', 'Docker Compose'],
  };
  for (const [id, [key, nombre]] of Object.entries(esperado)) {
    assert.deepEqual(iconForLanguage(id), { key, nombre }, id);
  }
});

import * as vscode from 'vscode';
import * as path from 'node:path';
import { DiscordClient, type ClientStatus } from './ipc/discordClient.js';
import { buildActivity } from './presence/buildActivity.js';
import { IdleTracker } from './presence/idle.js';
import { throttle } from './presence/throttle.js';
import type { EditorState } from './presence/types.js';

const SECCION = 'magikPresence';
const CMD_PAUSA = 'magikPresence.alternarPausa';
const ULTIMA_VENTANA = 'magikPresence.ultimaVentana';

type Editor = Pick<EditorState, 'fileName' | 'languageId' | 'projectPath' | 'projectName'>;

export function activate(context: vscode.ExtensionContext): void {
  const startTimestamp = Date.now();
  let paused = false;
  let client: DiscordClient | undefined;
  let status: ClientStatus = 'desconectado';
  let current: Editor = {};

  const config = () => vscode.workspace.getConfiguration(SECCION);
  const clientId = () => (config().get<string>('clientId') ?? '').trim();
  const hidden = () => config().get<string[]>('proyectosOcultos') ?? [];

  // Manda la ventana con foco; si ninguna lo tiene, la última que lo tuvo (para marcar «Inactivo»).
  const canSend = () =>
    vscode.window.state.focused || context.globalState.get<number>(ULTIMA_VENTANA) === process.pid;

  const projectOf = (uri?: vscode.Uri): Editor => {
    const folder = (uri && vscode.workspace.getWorkspaceFolder(uri)) ?? vscode.workspace.workspaceFolders?.[0];
    return folder ? { projectPath: folder.uri.fsPath, projectName: folder.name } : {};
  };

  const readEditor = () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      current = projectOf();
      return;
    }
    const doc = editor.document;
    // Paneles de salida, diffs de git, etc.: se mantiene el archivo anterior.
    if (doc.uri.scheme !== 'file' && doc.uri.scheme !== 'untitled') return;
    current = {
      fileName: path.basename(doc.fileName),
      languageId: doc.languageId,
      ...projectOf(doc.uri),
    };
  };

  const sender = throttle(() => {
    if (paused || !client || !canSend()) return;
    client.setActivity(
      buildActivity(
        {
          ...current,
          debugging: vscode.debug.activeDebugSession !== undefined,
          idle: idle.idle,
          startTimestamp,
        },
        hidden(),
      ),
    );
  }, 5_000);

  const idle = new IdleTracker(300_000, () => sender.call());

  const bar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left);
  bar.tooltip = 'Magik Presence';
  const updateBar = () => {
    if (!clientId()) {
      bar.text = '$(gear) Falta Client ID';
      bar.command = {
        command: 'workbench.action.openSettings',
        title: 'Configurar Client ID',
        arguments: [`${SECCION}.clientId`],
      };
      return;
    }
    bar.command = CMD_PAUSA;
    if (paused) bar.text = '$(debug-pause) Discord en pausa';
    else if (status === 'conectado') bar.text = '$(plug) Discord';
    else bar.text = '$(debug-disconnect) Discord cerrado';
  };

  const startClient = () => {
    client?.stop();
    client = undefined;
    status = 'desconectado';
    const id = clientId();
    if (id) {
      const c = new DiscordClient(id);
      c.onStatus((s) => {
        if (client !== c) return;
        status = s;
        updateBar();
      });
      client = c;
      c.start();
      sender.call();
    }
    updateBar();
  };

  const markFocused = () => {
    void context.globalState.update(ULTIMA_VENTANA, process.pid);
  };

  context.subscriptions.push(
    bar,
    { dispose: () => { client?.stop(); idle.dispose(); sender.dispose(); } },

    vscode.commands.registerCommand(CMD_PAUSA, () => {
      paused = !paused;
      if (paused) client?.setActivity(null);
      else sender.call();
      updateBar();
    }),

    vscode.window.onDidChangeActiveTextEditor(() => {
      readEditor();
      idle.touch();
      sender.call();
    }),

    vscode.workspace.onDidChangeTextDocument((e) => {
      // Solo el documento activo: los paneles de salida cambian solos y no son actividad.
      if (e.document === vscode.window.activeTextEditor?.document) idle.touch();
    }),

    vscode.window.onDidChangeTextEditorSelection(() => idle.touch()),

    vscode.window.onDidChangeWindowState((e) => {
      if (!e.focused) return;
      markFocused();
      readEditor();
      idle.touch();
      sender.call();
    }),

    vscode.debug.onDidChangeActiveDebugSession(() => sender.call()),

    vscode.workspace.onDidChangeWorkspaceFolders(() => {
      readEditor();
      sender.call();
    }),

    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(`${SECCION}.clientId`)) startClient();
      else if (e.affectsConfiguration(`${SECCION}.proyectosOcultos`)) sender.call();
    }),
  );

  if (vscode.window.state.focused) markFocused();
  readEditor();
  startClient();
  bar.show();
}

export function deactivate(): void {
  // Todo se libera desde context.subscriptions.
}

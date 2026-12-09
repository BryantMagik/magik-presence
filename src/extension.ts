import * as vscode from 'vscode';
import * as path from 'node:path';
import { DiscordClient, type ClientStatus } from './ipc/discordClient.js';
import { buildActivity } from './presence/buildActivity.js';
import { IdleTracker } from './presence/idle.js';
import { throttle } from './presence/throttle.js';
import { SharedState } from './presence/sharedState.js';
import type { EditorState } from './presence/types.js';

const SECCION = 'magikPresence';
const CMD_PAUSA = 'magikPresence.alternarPausa';

type Editor = Pick<EditorState, 'fileName' | 'filePath' | 'languageId' | 'projectPath' | 'projectName'>;

export function activate(context: vscode.ExtensionContext): void {
  const startTimestamp = Date.now();
  // Pausa y última ventana con foco, compartidas entre ventanas y entre reinicios.
  const shared = new SharedState(context.globalStorageUri.fsPath);
  let sentByMe = false;
  let unfocusTimer: NodeJS.Timeout | undefined;
  let client: DiscordClient | undefined;
  let status: ClientStatus = 'desconectado';
  let current: Editor = {};

  const config = () => vscode.workspace.getConfiguration(SECCION);
  const clientId = () => (config().get<string>('clientId') ?? '').trim();
  const hidden = () => config().get<string[]>('proyectosOcultos') ?? [];

  // Manda la ventana con foco; si ninguna lo tiene, la última que lo tuvo (para marcar «Inactivo»).
  const canSend = () => vscode.window.state.focused || shared.lastWindow === process.pid;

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
      filePath: doc.uri.scheme === 'file' ? doc.uri.fsPath : undefined,
      languageId: doc.languageId,
      ...projectOf(doc.uri),
    };
  };

  const sender = throttle(() => {
    if (!client) return;
    if (shared.paused || !canSend()) {
      // Esta ventana deja de mandar: borra lo que publicó para no dejar un estado viejo en Discord.
      if (sentByMe) {
        client.setActivity(null);
        sentByMe = false;
      }
      return;
    }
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
    sentByMe = true;
  }, 5_000);

  // window.state.active cubre también la terminal, el scroll y la lectura.
  const idle = new IdleTracker(
    300_000,
    () => sender.call(),
    () => vscode.window.state.focused && vscode.window.state.active,
  );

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
    if (shared.paused) bar.text = '$(debug-pause) Discord en pausa';
    else if (status === 'conectado') bar.text = '$(plug) Discord';
    else bar.text = '$(debug-disconnect) Discord cerrado';
  };

  const startClient = () => {
    client?.stop();
    client = undefined;
    sentByMe = false;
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
    shared.lastWindow = process.pid;
  };

  context.subscriptions.push(
    bar,
    {
      dispose: () => {
        client?.stop();
        idle.dispose();
        sender.dispose();
        clearTimeout(unfocusTimer);
      },
    },

    vscode.commands.registerCommand(CMD_PAUSA, () => {
      shared.paused = !shared.paused;
      if (shared.paused) {
        client?.setActivity(null);
        sentByMe = false;
      } else {
        sender.call();
      }
      updateBar();
    }),

    vscode.window.onDidChangeActiveTextEditor(() => {
      readEditor();
      idle.touch();
      sender.call();
    }),

    vscode.workspace.onDidChangeTextDocument((e) => {
      // Solo el documento activo: los paneles de salida cambian solos y no son actividad.
      const doc = e.document;
      if (doc !== vscode.window.activeTextEditor?.document) return;
      if (doc.uri.scheme === 'file' || doc.uri.scheme === 'untitled') idle.touch();
    }),

    vscode.window.onDidChangeTextEditorSelection(() => idle.touch()),

    vscode.window.onDidChangeWindowState((e) => {
      clearTimeout(unfocusTimer);
      if (!e.focused) {
        // Si otra ventana de VS Code toma el foco, esta debe borrar su estado. Se espera un
        // momento para que la otra ventana haya guardado que ahora es la última.
        unfocusTimer = setTimeout(() => sender.call(), 1_000);
        return;
      }
      if (e.active) idle.touch();
      markFocused();
      readEditor();
      updateBar();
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

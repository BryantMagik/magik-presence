// Actividad tal como la recibe Discord en SET_ACTIVITY.
export interface Activity {
  details?: string;
  state?: string;
  timestamps?: { start: number };
  assets?: {
    large_image?: string;
    large_text?: string;
    small_image?: string;
    small_text?: string;
  };
}

// Lo que está pasando en el editor. fileName es solo el nombre; filePath, la ruta completa.
export interface EditorState {
  fileName?: string;
  filePath?: string;
  languageId?: string;
  projectPath?: string;
  projectName?: string;
  debugging: boolean;
  idle: boolean;
  startTimestamp: number;
}

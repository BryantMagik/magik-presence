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

// Avisa cuando pasan timeoutMs sin actividad (touch) y cuando se vuelve a estar activo.
export class IdleTracker {
  private timer?: NodeJS.Timeout;
  private _idle = false;

  constructor(
    private readonly timeoutMs: number,
    private readonly onChange: (idle: boolean) => void,
    // Si devuelve true al vencer el plazo, se sigue contando como actividad.
    private readonly isActive: () => boolean = () => false,
  ) {
    this.arm();
  }

  get idle(): boolean {
    return this._idle;
  }

  touch(): void {
    this.arm();
    if (this._idle) {
      this._idle = false;
      this.onChange(false);
    }
  }

  dispose(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  private arm(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = undefined;
      if (this.isActive()) {
        this.arm();
        return;
      }
      this._idle = true;
      this.onChange(true);
    }, this.timeoutMs);
  }
}

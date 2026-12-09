// Avisa cuando pasan timeoutMs sin actividad (touch) y cuando se vuelve a estar activo.
export class IdleTracker {
  private timer?: NodeJS.Timeout;
  private _idle = false;

  constructor(
    private readonly timeoutMs: number,
    private readonly onChange: (idle: boolean) => void,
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
      this._idle = true;
      this.onChange(true);
    }, this.timeoutMs);
  }
}

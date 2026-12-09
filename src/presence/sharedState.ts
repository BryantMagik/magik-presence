import fs from 'node:fs';
import path from 'node:path';

interface Estado {
  lastWindow?: number;
  paused?: boolean;
}

// Estado compartido entre las ventanas de VS Code (cada una corre en su propio proceso).
// Se guarda en un archivo y se lee en cada consulta, así los cambios se ven al momento.
export class SharedState {
  private readonly file: string;

  constructor(private readonly dir: string) {
    this.file = path.join(dir, 'estado.json');
  }

  get lastWindow(): number | undefined {
    return this.read().lastWindow;
  }

  set lastWindow(pid: number | undefined) {
    this.write({ lastWindow: pid });
  }

  get paused(): boolean {
    return this.read().paused === true;
  }

  set paused(value: boolean) {
    this.write({ paused: value });
  }

  private read(): Estado {
    try {
      const data = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      return typeof data === 'object' && data !== null ? data : {};
    } catch {
      return {};
    }
  }

  private write(cambios: Estado): void {
    try {
      fs.mkdirSync(this.dir, { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify({ ...this.read(), ...cambios }));
    } catch {
      // Sin permisos de escritura: la extensión sigue funcionando con su propia ventana.
    }
  }
}

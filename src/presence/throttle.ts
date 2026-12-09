// Ejecuta fn como mucho una vez cada intervalMs. La primera llamada es inmediata;
// las que llegan durante la espera se agrupan en una sola ejecución al acabar.
export function throttle(fn: () => void, intervalMs: number): { call(): void; dispose(): void } {
  let timer: NodeJS.Timeout | undefined;
  let pending = false;

  const run = () => {
    fn();
    timer = setTimeout(() => {
      timer = undefined;
      if (pending) {
        pending = false;
        run();
      }
    }, intervalMs);
  };

  return {
    call() {
      if (timer) pending = true;
      else run();
    },
    dispose() {
      clearTimeout(timer);
      timer = undefined;
      pending = false;
    },
  };
}

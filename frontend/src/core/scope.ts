/** เก็บ timer / animation / listener ของหน้าหนึ่ง แล้วล้างทีเดียวตอนเปลี่ยนหน้า */
export class Scope {
  private cleanups: (() => void)[] = [];
  disposed = false;

  timeout(fn: () => void, ms: number) {
    const id = setTimeout(fn, ms);
    this.cleanups.push(() => clearTimeout(id));
  }

  interval(fn: () => void, ms: number) {
    const id = setInterval(fn, ms);
    this.cleanups.push(() => clearInterval(id));
  }

  frame(fn: (now: number) => void) {
    let id = requestAnimationFrame(function loop(now) {
      id = requestAnimationFrame(loop);
      fn(now);
    });
    this.cleanups.push(() => cancelAnimationFrame(id));
  }

  /** งานล้างอื่นๆ ตอนออกจากหน้า */
  cleanup(fn: () => void) {
    this.cleanups.push(fn);
  }

  onResize(fn: () => void) {
    addEventListener('resize', fn);
    this.cleanups.push(() => removeEventListener('resize', fn));
  }

  listen<K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    type: K,
    fn: (event: HTMLElementEventMap[K]) => void,
  ) {
    target.addEventListener(type, fn);
    this.cleanups.push(() => target.removeEventListener(type, fn));
  }

  dispose() {
    this.disposed = true;
    this.cleanups.splice(0).forEach((fn) => fn());
  }
}

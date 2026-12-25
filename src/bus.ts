// Tiny bridge between React and Phaser. `ctl` is read by the game every frame (no re-renders).
export const ctl = { locked: false, touch: { x: 0, y: 0 }, act: false };
const bus = new EventTarget();
export const emit = (t: string, d?: unknown) => bus.dispatchEvent(new CustomEvent(t, { detail: d }));
export const on = (t: string, f: (d: any) => void) => {
  const h = (e: Event) => f((e as CustomEvent).detail);
  bus.addEventListener(t, h);
  return () => bus.removeEventListener(t, h);
};

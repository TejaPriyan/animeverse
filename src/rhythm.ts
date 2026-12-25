export interface Note { t: number; lane: number; done?: boolean }

// Energy-flux onset detection on a mono signal. Runs locally; accuracy varies by song.
export function detectBeats(x: Float32Array, sr: number, maxNotes = 400): number[] {
  const hop = 1024, n = Math.floor(x.length / hop), en = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < hop; j++) { const v = x[i * hop + j]; s += v * v; } en[i] = Math.sqrt(s / hop); }
  const flux = new Float32Array(n); for (let i = 1; i < n; i++) flux[i] = Math.max(0, en[i] - en[i - 1]);
  const beats: number[] = [], win = 20; let last = -1;
  for (let i = win; i < n - 1; i++) {
    let m = 0; for (let k = i - win; k < i; k++) m += flux[k]; m /= win;
    if (flux[i] > m * 1.6 + 0.002 && flux[i] >= flux[i - 1] && flux[i] >= flux[i + 1]) {
      const t = (i * hop) / sr; if (t - last > 0.22) { beats.push(t); last = t; }
    }
  }
  return beats.slice(0, maxNotes);
}
export const toNotes = (beats: number[]): Note[] => beats.map((t, i) => ({ t, lane: (i * 7 + Math.floor(t * 3)) % 4 }));
export function judge(dt: number): 'perfect' | 'good' | 'miss' { const a = Math.abs(dt); return a < 0.07 ? 'perfect' : a < 0.15 ? 'good' : 'miss'; }

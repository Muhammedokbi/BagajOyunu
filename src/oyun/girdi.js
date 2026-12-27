// Klavye, fare, dokunmatik ve oyun kolu tek bir durumda toplanır.
import { kolBul } from './kol.js';
const TUS = { KeyW: 'ileri', ArrowUp: 'ileri', KeyS: 'geri', ArrowDown: 'geri', KeyA: 'sol', KeyD: 'sag', ShiftLeft: 'kos', ShiftRight: 'kos', KeyC: 'egil', ControlLeft: 'egil', KeyE: 'kullan', Enter: 'kullan', KeyF: 'fener', KeyG: 'fisek', KeyQ: 'tas', KeyT: 'dua', KeyV: 'tufek', KeyX: 'tufek', KeyR: 'pil', KeyM: 'harita', Tab: 'harita', KeyJ: 'notlar', Space: 'nefes', ArrowLeft: 'donSol', ArrowRight: 'donSag' };

export class Girdi {
  constructor(tuval) {
    this.tuval = tuval; this.basili = new Set(); this.vuruldu = new Set(); this.bakX = this.bakY = 0; this.eksen = { x: 0, y: 0 }; this.kilitli = false; this.surukle = false; this.hassas = 1; this.ters = false; this.acik = false; this.dokunmatik = matchMedia('(pointer: coarse)').matches; this.kilitRed = false; this.parmak = {}; this.sonKol = false; this.dKos = false; for (const t of ['keydown', 'mousedown', 'touchstart']) addEventListener(t, () => { this.sonKol = false; }, true);
    addEventListener('keydown', (e) => { if (!this.acik || e.metaKey || e.altKey || (e.target.closest?.('input,select,textarea')) || (['Enter', 'Space'].includes(e.code) && e.target.closest?.('.perde button'))) return; /* açık pencerede seçili düğmeye basılır */ const t = TUS[e.code]; if (!t) return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code) || (e.ctrlKey && t !== 'egil')) e.preventDefault(); if (!e.repeat) { this.basili.add(t); this.vuruldu.add(t); } });
    addEventListener('keyup', (e) => { const t = TUS[e.code]; if (t) this.basili.delete(t); }); addEventListener('blur', () => { this.basili.clear(); this.parmak = {}; });
    document.addEventListener('pointerlockchange', () => { const k = document.pointerLockElement === tuval; if (this.kilitli && !k) this.kilitCozuldu?.(); this.kilitli = k; if (k) this.kilitOldu = true; }); document.addEventListener('pointerlockerror', () => this.#kilitOlmadi());
    this.esc = false; this.escT = -1e4; this.bekleyen = false; addEventListener('keydown', (e) => { if (e.code === 'Escape') this.esc = true; }, true); addEventListener('keyup', (e) => { if (e.code !== 'Escape') return; this.esc = false; if (this.bekleyen) { this.bekleyen = false; setTimeout(() => this.kilitle(), 40); } }, true); addEventListener('blur', () => { this.esc = false; });
    tuval.addEventListener('mousemove', (e) => { if (!this.acik) return; if (this.kilitli) { this.bakX += Math.max(-200, Math.min(200, e.movementX)); this.bakY += Math.max(-200, Math.min(200, e.movementY)); } else if (this.surukle || this.kilitRed) { if (this.sx !== undefined) { const k = this.surukle ? 1.5 : 1.15; this.bakX += (e.clientX - this.sx) * k; this.bakY += (e.clientY - this.sy) * k; } this.sx = e.clientX; this.sy = e.clientY; } });
    tuval.addEventListener('mouseleave', () => { this.sx = undefined; });
    tuval.addEventListener('mousedown', (e) => { if (!this.acik) return; if (!this.kilitli && !this.dokunmatik) { this.kilitle(); this.surukle = true; this.sx = e.clientX; this.sy = e.clientY; if (!this.kilitRed) return; } if (e.button === 0) { this.basili.add('kullan'); this.vuruldu.add('kullan'); this.vuruldu.add('tetik'); } if (e.button === 2) this.vuruldu.add('fener'); });
    addEventListener('mouseup', (e) => { this.surukle = false; if (e.button === 0) this.basili.delete('kullan'); }); tuval.addEventListener('contextmenu', (e) => e.preventDefault());
    this.#dokunma();
  }
  /** Esc basılıyken bağlanmak aynı basışla bağın kopması demektir: tuş kalkınca bağlanır */
  kilitle() { if (this.dokunmatik || this.kilitRed) return; if (this.esc) { this.bekleyen = true; return; } try { const s = this.tuval.requestPointerLock?.({ unadjustedMovement: false }); s?.catch?.(() => this.#kilitOlmadi()); } catch { this.#kilitOlmadi(); } }
  /** Tarayıcı Esc'ten sonra kısa süre bağlamaz. Fare bir kez bağlandıysa bu geçicidir, "tıklayın" yazısı çıkar; hiç bağlanamadıysa fare bağsız kullanılır */
  #kilitOlmadi() { if (!this.kilitOldu) this.kilitRed = true; }
  /** Bir pencere Esc ile kapandı: aynı basış duraklatmayı açmasın */
  escKapandi() { this.escT = performance.now(); this.vuruldu.clear(); }
  get escYeni() { return this.esc || performance.now() - this.escT < 450; }
  birak() { this.kilitli = false; try { if (document.pointerLockElement) document.exitPointerLock(); } catch { /* destek yok */ } }
  #dokunma() { // sol yarı: yürüme çubuğu, sağ yarı: bakış
    const t = this.tuval, son = (e) => { for (const p of e.changedTouches) { const q = this.parmak[p.identifier]; if (q?.tur === 'cubuk') { this.eksen.x = this.eksen.y = 0; this.dKos = false; this.cubuk?.(null); } delete this.parmak[p.identifier]; } };
    t.addEventListener('touchstart', (e) => { this.dokunmatik = true; if (!this.acik) return; e.preventDefault(); for (const p of e.changedTouches) { const sol = p.clientX < innerWidth * 0.45 && !Object.values(this.parmak).some((q) => q.tur === 'cubuk'); this.parmak[p.identifier] = { tur: sol ? 'cubuk' : 'bak', x: p.clientX, y: p.clientY, x0: p.clientX, y0: p.clientY }; if (sol) this.cubuk?.({ x: p.clientX, y: p.clientY, dx: 0, dy: 0 }); } }, { passive: false });
    t.addEventListener('touchmove', (e) => { if (!this.acik) return; e.preventDefault(); for (const p of e.changedTouches) { const q = this.parmak[p.identifier]; if (!q) continue; if (q.tur === 'bak') { this.bakX += (p.clientX - q.x) * 2.3; this.bakY += (p.clientY - q.y) * 2.0; q.x = p.clientX; q.y = p.clientY; } else { const R = 58; let dx = p.clientX - q.x0, dy = p.clientY - q.y0; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } this.eksen.x = dx / R; this.eksen.y = -dy / R; this.dKos = l > R * 1.55 && dy < 0; this.cubuk?.({ x: q.x0, y: q.y0, dx, dy }); } } }, { passive: false }); t.addEventListener('touchend', son); t.addEventListener('touchcancel', son);
  }
  /** Ekran düğmeleri */
  dugme(ad, bas) { if (bas) { this.basili.add(ad); this.vuruldu.add(ad); } else this.basili.delete(ad); }
  #kolOku(dt) { const k = kolBul(); if (!k) return null; const o = (v) => (Math.abs(v) < 0.16 ? 0 : v), es = (this.kolEski ??= {}); [['kullan', 0], ['egil', 1], ['fener', 2], ['harita', 3], ['tas', 4], ['fisek', 5], ['nefes', 6], ['pil', 13], ['notlar', 8], ['dua', 12], ['tufek', 15]].forEach(([ad, i]) => { const b = k.buttons[i]?.pressed; if (b && !es[i]) this.vuruldu.add(ad); if (b) this.basili.add(ad); else if (es[i]) this.basili.delete(ad); es[i] = b; }); this.bakX += o(k.axes[2]) * dt * 1000; this.bakY += o(k.axes[3]) * dt * 760; return { x: o(k.axes[0]), y: -o(k.axes[1]), kos: k.buttons[10]?.pressed || k.buttons[7]?.pressed }; }
  /** Bir adımlık girdiyi okur ve tek vuruşları tüketir */
  oku(dt) {
    const g = this.#kolOku(dt), b = this.basili, x = (b.has('sag') ? 1 : 0) - (b.has('sol') ? 1 : 0) + this.eksen.x + (g?.x || 0), y = (b.has('ileri') ? 1 : 0) - (b.has('geri') ? 1 : 0) + this.eksen.y + (g?.y || 0), l = Math.max(1, Math.hypot(x, y)), k = 0.0021 * this.hassas; const don = (b.has('donSag') ? 1 : 0) - (b.has('donSol') ? 1 : 0);
    const r = { x: x / l, y: y / l, kos: b.has('kos') || this.dKos || !!g?.kos, yaw: -this.bakX * k - don * dt * 2.1, pitch: (this.ters ? 1 : -1) * this.bakY * k, kullan: b.has('kullan'), nefes: b.has('nefes'), dua: b.has('dua'), vur: this.vuruldu }; this.vuruldu = new Set(); this.bakX = this.bakY = 0; return r;
  }
}
/** Hiç girdi yokken kullanılan boş durum (bot ve ara sahne) */
export const bosGirdi = () => ({ x: 0, y: 0, kos: false, yaw: 0, pitch: 0, kullan: false, nefes: false, dua: false, vur: new Set() });

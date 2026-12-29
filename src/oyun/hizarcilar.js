// Okbi ve Mehdi: üç gecedir hızara kapanmış usta ile genç işçi. Hep yan yana dururlar, konuşan başını oynatır, O yaklaşınca ikisi de siner.
import { Group, Mesh, Vector3, CylinderGeometry, TorusGeometry, SphereGeometry, MeshStandardMaterial } from 'three';
import { Figur } from '../dunya/insan.js';
import { clamp, lerp, gurultu3 } from '../yardimci/matematik.js';

/** Hızarın içinde duvara yaslı iki yer: [x, z, dönüş, ayakta mı]. kose: zincirli kapının yanı, ocak: kazan tarafı */
const YER = {
  kose: { okbi: [9.62, -4.98, 0.1, 0], mehdi: [8.72, -5.0, -0.05, 0], fener: [9.2, -4.1] },
  ocak: { okbi: [-0.55, -4.95, -0.35, 1], mehdi: [-1.42, -5.0, -0.2, 0], fener: [-0.95, -4.12] },
};
const KIM = ['okbi', 'mehdi'];

export class Hizarcilar {
  constructor(D, carp) {
    this.D = D; this.ins = D.yer.hizar.ins; this.kapi = D.yer.hizar.kapilar.dogu.poz; this.ad = null; this.konusan = null; this.f = {}; this.k = {};
    KIM.forEach((ad, i) => { const f = (this.f[ad] = new Figur('adam', ad)); f.kok.visible = false; D.sahne.add(f.kok); const c = carp.kutu(0, 0, 0.36, 0.34, 0, this.ins.y, this.ins.y + 1.7, { gor: false, tur: 'insan' }); c.pasif = true; this.k[ad] = { c, ayak: 0, sin: 0, bx: 0, by: 0, faz: i * 7.3, kafa: new Vector3() }; });
    // yerde gaz lambası
    const g = (this.fener = new Group()), m = D.M, cam = new MeshStandardMaterial({ color: 0x2a1a0a, emissive: 0xffa24a, emissiveIntensity: 0, roughness: 0.3 });
    const ek = (geo, mat, y) => { const q = new Mesh(geo, mat); q.position.y = y; q.castShadow = false; g.add(q); return q; }; ek(new CylinderGeometry(0.075, 0.085, 0.07, 16), m.pas, 0.035); ek(new CylinderGeometry(0.045, 0.05, 0.13, 14), cam, 0.135); ek(new CylinderGeometry(0.022, 0.058, 0.05, 14), m.pas, 0.225); const t = ek(new TorusGeometry(0.085, 0.005, 6, 20, Math.PI), m.demir, 0.16); t.scale.y = 1.25; ek(new SphereGeometry(0.012, 8, 6), m.demir, 0.255);
    g.visible = false; D.sahne.add(g); this.isik = D.lamba({ poz: new Vector3(), renk: 0xffa552, guc: 0, menzil: 7.5, hale: 0.28, titrek: 0.22, malzeme: cam, kor: 2.4 });
  }
  /** `kose`, `ocak` ya da null (ortada yoklar). Yer değiştiyse true */
  yerles(ad) {
    if (this.ad === ad) return false; this.ad = ad; this.mh = 'var'; this.burk = 0; this.disari = false; const y = YER[ad], I = this.ins; this.konusan = null;
    for (const k of KIM) { const f = this.f[k], q = this.k[k]; f.kok.visible = !!y; q.c.pasif = !y; if (!y) continue; const [x, z, d, ayak] = y[k], p = I.v(x, 0.03, z); f.kok.position.copy(p); f.kok.rotation.set(0, d, 0); q.c.x = p.x; q.c.z = p.z; q.ayak = q.hAyak = ayak; q.sin = 0; q.kafa.set(p.x, p.y + (ayak ? 1.6 : 0.95), p.z + 0.1); }
    this.fener.visible = !!y; this.isik.guc = y ? 0.62 : 0; for (const k of KIM) if (this.oluMu?.(k)) this.k[k].c.pasif = true; if (y) { this.fener.position.copy(I.v(y.fener[0], 0.03, y.fener[1])); this.isik.poz.copy(this.fener.position).y += 0.2; } return true;
  }
  /** Mehdi'nin hâli: 'var' yerinde, 'yok' ortada değil, 'yurur' kapıdan yerine koşar */
  mehdi(hal) {
    const f = this.f.mehdi, q = this.k.mehdi, y = YER[this.ad]?.mehdi; this.mh = hal; this.burk = q.burk = 0; if (!y) return; if (hal === 'yurur') { this.yol = [[9.8, -0.2], [-1.3, -0.3], [-1.42, -4.9]].map(([x, z]) => this.ins.v(x, 0.03, z)); f.kok.position.copy(this.yol.shift()); q.ayak = q.hAyak = 1; q.evre = 0; } else { f.kok.position.copy(this.ins.v(y[0], 0.03, y[1])); f.kok.rotation.set(0, y[2], 0); q.hAyak = hal === 'yok' ? y[3] : this.sahte ? y[3] : 1; } q.c.pasif = hal !== 'var';
  }
  /** Gerçek Mehdi kapı açılınca eşikte durur; o: { t } gorev.js'ten gelir. Çekilince karanlığa sürüklenir */
  esik(s) { this.mh = 'esik'; this.es = s; this.k.mehdi.c.pasif = true; }
  #esikte(o, dt) {
    const f = this.f.mehdi, q = this.k.mehdi, s = this.es, I = this.ins, u = s.cek > 0 ? s.cek : 0, x = lerp(11.75, 11.3, clamp(s.t / 0.7)) + u * u * 9.5, p = I.v(x, 0.03, -0.2 + u * 0.7), kam = this.D.kam.position; f.sifirla(); f.kok.visible = true; f.kok.position.copy(p); f.kok.rotation.set(0, -Math.PI / 2, 0, 'YXZ'); q.sin = 0; q.ayak = q.hAyak = 1; q.by = clamp(Math.atan2(kam.x - p.x, kam.z - p.z) + Math.PI / 2, -0.8, 0.8); q.bx = 0; void dt;
    if (!u) { durus(f, q, o.t, 1, 0); f.uzan('R', -0.12, 1.3, 0.5, [-0.8, -0.8, 0], clamp(s.t * 2)); } else { const w = Math.sin(o.t * 21), k = clamp(u * 5); f.kok.rotation.set(-1.1 * k, -Math.PI / 2, 0, 'YXZ'); f.kok.position.y += 0.2 * k; f.don('gogus', 0.4 * k, w * 0.3, 0); f.don('bas', -0.5 * k, w * 0.4, 0); for (const [y, i] of [['S', 1], ['R', -1]]) { f.don('bacak' + y, -0.4 + w * i * 0.5, 0, i * 0.2); f.don('diz' + y, 0.7 - w * i * 0.5, 0, 0); f.uzan(y, i * 0.22, 1.5 + w * 0.05, 0.62, [i, -0.4, 0], 1); } }
    f.kok.updateMatrixWorld(true); q.kafa.set(0, 0.1, 0.02).applyMatrix4(f.kemik.bas.matrixWorld);
  }
  /** Sesin geldiği yer: konuşanın ağzı; taklit eden cinse kapının dışı */
  agiz(tur, p) { const K = this.kapi, dis = { x: K.x + 1.6, y: K.y + 0.4, z: K.z + 0.4 }; if (this.disari && tur === 'mehdi') return dis; if (this.disari && tur === 'taklit') return this.k.mehdi.kafa; if (this.ad === 'kose' && this.k[tur] && p && (Math.abs(p.x - this.ins.x) > 11.3 || Math.abs(p.z - this.ins.z) > 5.7)) return { x: K.x - 0.5, y: K.y + 0.3, z: K.z }; if (tur === 'taklit') return { x: this.kapi.x + 1.6, y: this.kapi.y + 0.4, z: this.kapi.z + 0.8 }; return this.ad && this.k[tur] ? this.k[tur].kafa : undefined; }

  gorunum(dt, o) {
    if (!this.ad) return; const kam = this.D.kam.position, uzak = Math.hypot(kam.x - this.ins.x, kam.z - this.ins.z) > 42; for (const k of KIM) this.f[k].kok.visible = !uzak && !(k === 'mehdi' && this.mh === 'yok'); this.fener.visible = !uzak; if (uzak) return;
    const c = o.canavar, H = this.D.yer.hizar, vuran = o.gorev.kul?.vuran, icte = c.var && c.gorunur && Math.abs(c.p.x - H.ins.x) < 12 && Math.abs(c.p.z - H.ins.z) < 6.5, kon = this.konusan && this.konusan.son > o.t ? this.konusan.tur : null; let sars = 0; if (vuran) sars = clamp(vuran.sars);
    KIM.forEach((ad) => {
      if (o.olum.av?.ad === ad) { this.f[ad].kok.visible = true; o.olum.kurban(this.f[ad], o.t); return; } if (o.olum.olu(ad)) { this.f[ad].kok.visible = true; this.k[ad].c.pasif = true; o.olum.ceset(this.f[ad], ad); return; } if (ad === 'mehdi' && this.mh === 'yok') return; if (ad === 'mehdi' && this.mh === 'esik') { this.#esikte(o, dt); return; } if (ad === 'mehdi' && this.mh === 'yurur') { const f = this.f.mehdi, q = this.k.mehdi, p = f.kok.position, h = this.yol[0]; if (!h) { this.mehdi('var'); return; } const dx = h.x - p.x, dz = h.z - p.z, m = Math.hypot(dx, dz), v = 3.6 * dt; if (m <= v) { p.copy(h); this.yol.shift(); } else { p.x += (dx / m) * v; p.z += (dz / m) * v; q.evre += (v / 0.72) * Math.PI; const a = Math.atan2(dx, dz) - f.kok.rotation.y; f.kok.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 9)); } f.sifirla(); f.yuru(q.evre, 1, { adim: 0.8, sendele: 0.2 }); f.don('gogus', 0.25, 0, 0); f.kok.updateMatrixWorld(true); q.kafa.set(0, 0.1, 0.02).applyMatrix4(f.kemik.bas.matrixWorld); return; }
      const f = this.f[ad], q = this.k[ad]; if (f.kafa) { f.kafa.olu = 0; f.kafa.korku = clamp(0.25 + q.sin * 0.7 + sars * 0.5); f.kafa.bakma = false; } const t = o.t + q.faz, y = (a, b, h) => lerp(a, b, 1 - Math.exp(-dt * h)); q.ayak = y(q.ayak, icte ? 0 : q.hAyak, 2.2); q.sin = y(q.sin, icte ? 1 : vuran ? 0.35 : 0, icte ? 5 : 2);
      // bakış: vurulan kapı, içerideki O, konuşan arkadaş ya da Yiğit
      const oteki = KIM.find((k) => k !== ad), h = icte ? c.p : vuran ? vuran.poz : kon === oteki && Math.sin(t * 0.8) > 0.2 ? this.k[oteki].kafa : kam, dx = h.x - f.kok.position.x, dz = h.z - f.kok.position.z, hy = h === kam ? kam.y : h.y + (h === c.p ? 1.5 : 0); let yon = Math.atan2(dx, dz) - f.kok.rotation.y; yon = Math.atan2(Math.sin(yon), Math.cos(yon));
      q.by = y(q.by, clamp(yon, -1.25, 1.25), 4.5); q.bx = y(q.bx, clamp(-Math.atan2(hy - q.kafa.y, Math.hypot(dx, dz)), -0.45, 0.4), 4.5); if (ad === 'mehdi' && this.sahte) { q.by = clamp(yon, -1.45, 1.45); sars = 0; } durus(f, q, ad === 'mehdi' && this.sahte ? 0.4 : t, kon === ad || (ad === 'mehdi' && kon === 'taklit') ? 1 : 0, sars); if (ad === 'mehdi' && this.sahte) { /* gözünü kırpmadan bakar, başı yana düşük; açığa çıkarken boynu burulur */ q.burk = y(q.burk || 0, this.burk || 0, 1.6); const b = q.burk; f.don('boyun', q.bx * 0.4 - b * 0.3, q.by * 0.4 + b * 1.1, 0.1 + b * 0.25); f.don('bas', q.bx * 0.6 + b * (0.2 + gurultu3(o.t * 17, 3, 1) * 0.25), q.by * 0.5 + b * 1.7 + b * gurultu3(o.t * 21, 7, 1) * 0.3, 0.22 + b * 0.5); f.don('gogus', 0.07 + b * (0.35 + gurultu3(o.t * 13, 2, 2) * 0.12), 0, b * 0.2); }
    });
  }
}
/** ayak 0: sırtı duvarda dizleri karnında, 1: ayakta kolları kavuşuk; sin: başını kollarının arasına alır */
export function durus(f, q, t, konus, sars) {
    const K = f.kemik, a = q.ayak * q.ayak * (3 - 2 * q.ayak), s = q.sin, tit = gurultu3(t * 11, 3, 1) * (0.008 + s * 0.02 + sars * 0.03), nef = Math.sin(t * (1.5 + s * 2.4)) * (0.016 + s * 0.014), bas = konus * (Math.sin(t * 7.3) * 0.035 + gurultu3(t * 3.1, 5, 2) * 0.09);
    f.sifirla(); K.kalca.position.y = lerp(0.17, f.kalcaY.y - 0.012, a) + nef * 0.1; K.kalca.position.z = lerp(-0.1, 0, a); f.don('kalca', lerp(-0.16, 0.02, a), tit, 0); f.don('bel', lerp(0.22, 0.03, a) + s * 0.14, 0, 0); f.don('gogus', lerp(0.3, 0.07, a) + nef + s * 0.22 + tit, q.by * 0.16, 0);
    for (const [y, i] of [['S', 1], ['R', -1]]) { f.don('bacak' + y, lerp(-2.05, -0.03 - i * 0.03, a), 0, i * lerp(0.13, 0.05, a)); f.don('diz' + y, lerp(1.98, 0.07, a), 0, 0); f.don('ayak' + y, lerp(0.24, -0.04, a), i * 0.12 * a, 0); }
    const on = lerp(0.42, 0.1, a) + s * 0.5; f.don('boyun', q.bx * 0.4 - on * 0.3 + s * 0.2, q.by * 0.38, tit * 2); f.don('bas', q.bx * 0.6 - on * 0.5 + bas + s * 0.35, q.by * 0.46, bas * 0.7 + tit);
    // eller: otururken dizde, ayakta göğüste, sinince başta
    f.kok.updateMatrixWorld(true); const M = f._ters ?? (f._ters = f.kok.matrixWorld.clone()); M.copy(f.kok.matrixWorld).invert(); const kf = q.kafa.set(0, 0.1, 0.02).applyMatrix4(K.bas.matrixWorld), kx = q.y0 ?? (q.y0 = new Vector3()); kx.copy(kf).applyMatrix4(M);
    for (const [y, i] of [['S', 1], ['R', -1]]) { const ox = lerp(i * 0.1, -i * 0.012, a), oy = lerp(0.5, 1.165 + i * 0.03, a), oz = lerp(0.34, 0.175 + (i > 0 ? 0.03 : 0), a); f.uzan(y, lerp(ox, kx.x + i * 0.105, s), lerp(oy, kx.y + 0.03, s) + tit, lerp(oz, kx.z + 0.01, s), [i * 0.8, -0.7, lerp(-0.2, 0.25, s)], 1); }
}

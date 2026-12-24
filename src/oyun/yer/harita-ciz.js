// Kâğıt harita: duvarda, oyuncunun elinde ve sitede aynı çizim.
import { YER, PATIKA, DERE } from '../harita.js';
import { rastgele } from '../../yardimci/matematik.js';

const DAR = '"Barlow Condensed","Arial Narrow",sans-serif';
/** Hem duvardaki hem oyuncunun elindeki kâğıt harita */
export function haritaCiz(g, w, h, { isaret = {}, ben = null, buyuk = false, enaz = 0 } = {}) {
  const X = (x) => ((x + 300) / 318) * w * 0.94 + w * 0.03, Y = (z) => ((z + 150) / 300) * h * 0.92 + h * 0.03, r = rastgele(5);
  g.fillStyle = '#b9a67c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,48,20' : '235,220,180'},${r() * 0.05})`; g.beginPath(); g.ellipse(r() * w, r() * h, r() * w * 0.12, r() * h * 0.05, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(60,40,20,.28)'; g.lineWidth = w / 700; for (const k of [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(w * k, 0); g.lineTo(w * k, h); g.moveTo(0, h * k); g.lineTo(w, h * k); g.stroke(); }
  g.strokeStyle = 'rgba(40,60,30,.5)'; g.lineWidth = w / 520; for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, s = w * 0.008; g.beginPath(); g.moveTo(x - s * 0.5, y + s); g.lineTo(x, y); g.lineTo(x + s * 0.5, y + s); g.stroke(); }
  const yol = (n, renk, kal, kes) => { g.strokeStyle = renk; g.lineWidth = kal; g.setLineDash(kes || []); g.lineJoin = 'round'; g.beginPath(); n.forEach(([x, z], i) => (i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)))); g.stroke(); g.setLineDash([]); };
  yol(DERE, '#4c6a78', w / 90); yol([[0, -150], [0, 150]], '#4a3a28', w / 60); yol([[0, -150], [0, 150]], '#c9b88e', w / 105); for (const p of PATIKA) yol(p, '#5b2f18', w / 260, [w / 90, w / 130]);
  g.textAlign = 'center'; g.fillStyle = '#2a1a0c'; const f = Math.max(buyuk ? w / 44 : w / 26, w * enaz); for (const k in YER) { if (k === 'cikis' && !isaret.cikis) continue; const m = YER[k], x = X(m.x), y = Y(m.z); g.strokeStyle = '#2a1a0c'; g.lineWidth = w / 380; g.beginPath(); g.arc(x, y, w / 130, 0, 7); g.stroke(); g.font = `500 ${f}px ${DAR}`; if (k === 'araba') { g.textAlign = 'right'; g.fillText(m.ad, x - w / 42, y + f * 0.85); g.textAlign = 'center'; } else if (k === 'cukur') { g.textAlign = 'right'; g.fillText(m.ad, x - w / 30, y + f * 0.35); g.textAlign = 'center'; } else g.fillText(m.ad, x, y + (isaret[k] && isaret[k] !== 'bitti' ? w / 46 + f * 1.02 : f * 1.25)); }
  for (const k in isaret) { if (!isaret[k] || !YER[k]) continue; const x = X(YER[k].x), y = Y(YER[k].z), s = w / 46; g.strokeStyle = isaret[k] === 'bitti' ? 'rgba(40,70,40,.85)' : '#a01208'; g.lineWidth = w / 200; g.beginPath(); if (isaret[k] === 'bitti') { g.moveTo(x - s * 0.6, y); g.lineTo(x - s * 0.1, y + s * 0.5); g.lineTo(x + s * 0.8, y - s * 0.7); } else { g.arc(x, y, s, 0.3, 6.5); } g.stroke(); }
  if (ben) { const x = X(ben.x), y = Y(ben.z), s = w / 70; g.save(); g.translate(x, y); g.rotate(-ben.yon + Math.PI); g.fillStyle = '#a01208'; g.beginPath(); g.moveTo(0, s * 1.3); g.lineTo(s * 0.75, -s); g.lineTo(0, -s * 0.5); g.lineTo(-s * 0.75, -s); g.fill(); g.restore(); }
  g.font = `700 ${w / 30}px ${DAR}`; g.textAlign = 'left'; g.fillStyle = '#2a1a0c'; g.fillText('KARAÇAM', w * 0.04, h * 0.955); g.beginPath(); g.moveTo(w * 0.95, h * 0.07); g.lineTo(w * 0.94, h * 0.115); g.lineTo(w * 0.96, h * 0.115); g.fill(); g.font = `700 ${w / 44}px ${DAR}`; g.fillText('K', w * 0.944, h * 0.15);
}

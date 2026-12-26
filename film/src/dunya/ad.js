// Açılışta yolun ortasında, sisin içinde duran film adı. Farlar aydınlatır, ıslak asfaltta yansır.
import { Group, Mesh, PlaneGeometry, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, DoubleSide } from 'three';
import { KATMAN } from '../efekt/ortak.js';
import { rastgele, TAU } from '../yardimci/matematik.js';

export function filmAdi() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'), r = rastgele(33);
  g.font = '700 1080px "Barlow Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#cfc8b6';
  const o = g.measureText('BAGAJ'), k = Math.min(1, 1960 / o.width); g.setTransform(k, 0, 0, 1, 1024, 0); g.fillText('BAGAJ', 0, 884);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 1500; i++) { const x = r() * 2048, y = Math.pow(r(), 0.55) * 1024, b = 3 + r() * r() * 42; g.fillStyle = `rgba(${52 + r() * 40},${34 + r() * 18},20,${0.05 + r() * 0.16})`; g.beginPath(); g.ellipse(x, y, b, b * (0.4 + r()), r() * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 240; i++) { const x = r() * 2048, y0 = r() * 500, l = 160 + r() * 560, q = g.createLinearGradient(0, y0, 0, y0 + l); q.addColorStop(0, 'rgba(48,30,18,.34)'); q.addColorStop(1, 'rgba(48,30,18,0)'); g.fillStyle = q; g.fillRect(x, y0, 1.5 + r() * 7, l); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  const kok = new Group(), m = new MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.5, side: DoubleSide, emissive: 0xffe2bd, emissiveMap: t, emissiveIntensity: 0.10, envMapIntensity: 0.4 });
  const yan = new MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.8, color: 0x3a3128, side: DoubleSide });
  for (let i = 0; i < 7; i++) { const p = new Mesh(new PlaneGeometry(2, 1), i ? yan : m); p.position.set(0, 0.5 - 0.137, -i * 0.022); p.castShadow = i === 0; p.receiveShadow = true; p.layers.enable(KATMAN.YANSIMA); kok.add(p); }
  kok.visible = false; kok.userData.mat = m; return kok;
}

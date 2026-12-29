// Oyundaki Bertuğ'un kemiklerini örnek duruşlarda ölçer; motorun sınamaları kendi iskeletini bunlarla karşılaştırır.
//   node motor/araclar/durus.mjs            motor/cekirdek/sinama/durus.json dosyasını yazar (Playwright ister)
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
const KOK = join(dirname(fileURLToPath(import.meta.url)), '../..'), PORT = 5397, { chromium } = createRequire(process.env.PLAYWRIGHT || '/opt/node-tools/node_modules/')('playwright');
const sn = spawn('node', ['araclar/sunucu.mjs', String(PORT)], { cwd: KOK, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage(); await p.addInitScript(() => { try { localStorage.setItem('bagaj-oyun.ayar', JSON.stringify({ kalite: 'dusuk' })); } catch {} }); await p.goto(`http://localhost:${PORT}/`);
  const r = await p.evaluate(async () => {
    await __bagaj.yukle(); const C = __bagaj.oyun.canavar, f = C.fig, { Matrix4 } = await import('three'), l = [];
    const D = [
      { ad: 'dur', t: 1.3 }, { ad: 'bak', poz: 'bak', t: 2.7, sure: 0.6 }, { ad: 'yuru', poz: 'yuru', t: 0.4, evre: 1.1, hiz: 1.35 }, { ad: 'yuru2', poz: 'yuru', t: 5.25, evre: 4.4, hiz: 0.6 },
      { ad: 'kos', poz: 'kos', t: 3.1, evre: 2.0, hiz: 5 }, { ad: 'dort', poz: 'kos', t: 7.7, evre: 0.9, hiz: 8, emek: 1 }, { ad: 'dort2', poz: 'kos', t: 9.05, evre: 5.6, hiz: 3, emek: 1, bozul: 0.6 }, { ad: 'inerken', poz: 'kos', t: 2.2, evre: 3.3, hiz: 4, emek: 0.35 },
      { ad: 'kamas', poz: 'kos', t: 1.9, evre: 0.5, hiz: 0, kam: 1 }, { ad: 'cok', poz: 'cok', t: 6.6 }, { ad: 'yan', poz: 'yan', t: 0.8 }, { ad: 'kokla', poz: 'kokla', t: 4.2 },
      { ad: 'vurul', poz: 'vurul', t: 1.0, sure: 0.3 }, { ad: 'at', poz: 'at', t: 1.4, sure: 0.6 }, { ad: 'uzan', poz: 'uzan', t: 2.05 },
    ];
    Object.assign(C, { sahnede: true, gorunur: true, durum: 'bekle', basH: 0 }); C.p.set(0, 0, 0); C.yon = 0;
    for (const q of D) {
      Object.assign(C, { emekler: (q.emek || 0) > 0.5, dort: false, emek: q.emek || 0, alcal: 0, kam: q.kam || 0, evre: q.evre || 0, hiz: q.hiz || 0, bozul: q.bozul || 0, t: q.sure ?? 0, sahne: { poz: q.poz || 'dur' } });
      C.ciz(q.t, 0); f.kok.updateMatrixWorld(true); const g = new Matrix4().copy(f.kok.matrixWorld).invert(), m = {}; for (const k in f.kemik) m[k] = new Matrix4().multiplyMatrices(g, f.kemik[k].matrixWorld).elements.map((v) => +v.toFixed(5));
      l.push({ ...q, poz: q.poz || 'dur', kemik: m });
    }
    return { o: f.o, sira: Object.keys(f.kemik), durus: l };
  });
  writeFileSync(join(KOK, 'motor/cekirdek/sinama/durus.json'), JSON.stringify(r)); console.log(r.durus.length, 'duruş,', r.sira.length, 'kemik, o =', r.o);
} finally { await b.close(); sn.kill(); }

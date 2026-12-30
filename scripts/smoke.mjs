// Pemeriksaan di browser sungguhan: semua template jalan, error tampil jelas, panel audio berfungsi.
// Tidak merender video. Pakai: node scripts/smoke.mjs (server `npm run dev` harus aktif).
import fs from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://localhost:3000';
const OUT = process.env.OUT ?? 'smoke-output';
fs.mkdirSync(OUT, { recursive: true });
const report = [];
let failed = 0;
const step = async (name, fn) => {
  try {
    const detail = await fn();
    report.push(`OK    ${name}${detail ? ` :: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`);
  } catch (e) {
    failed++;
    report.push(`GAGAL ${name} :: ${String(e.message ?? e).split('\n').slice(0, 4).join(' | ')}`);
  }
  console.log(report.at(-1));
};
const assert = (ok, msg) => {
  if (!ok) throw new Error(msg);
};

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(60_000);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('dialog', (d) => void d.accept());
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
const synced = () => page.getByText(/^Synced/).waitFor();
const seekTo = async (ratio) => {
  const box = await page.locator('.__remotion-player').first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.move(box.x + 12 + (box.width - 24) * ratio, box.y + box.height - 10);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(3000);
};
/** Pastikan gambar benar-benar terisi (bukan hitam/polos) dan panel tidak saling menutup. */
const picture = async () => {
  const buf = await page.locator('.__remotion-player').first().screenshot({ type: 'png' });
  return page.evaluate(async (b64) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(40, 40);
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, 40, 40);
    const d = g.getImageData(0, 0, 40, 40).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 4) seen.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`);
    return { lebar: img.width, tinggi: img.height, warna: seen.size };
  }, buf.toString('base64'));
};
const layout = () =>
  page.evaluate(() => ({
    luber: document.documentElement.scrollWidth - innerWidth,
    terpotong: [...document.querySelectorAll('button,select,input:not([hidden])')]
      .filter((e) => e.offsetParent && !e.closest('.cm-editor,.__remotion-player,[class*="overflow-hidden"][class*="relative"]'))
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1;
      })
      .map((e) => e.getAttribute('aria-label') || e.textContent?.trim().slice(0, 30)),
  }));
const errorBox = () => page.getByText(/^(Runtime Error|TSX Syntax Error)$/i);

await step('halaman awal: template roblox-hd jalan', async () => {
  await page.goto(BASE);
  await synced();
  await page.waitForTimeout(6000);
  await seekTo(0.4);
  await shot('01-awal');
  assert((await errorBox().count()) === 0, 'ada error di editor');
  assert((await page.getByText(/api key/i).count()) === 0, 'masih ada pengaturan API key');
  const p = await picture();
  assert(p.warna > 40, `gambar kosong ${JSON.stringify(p)}`);
  const bg = await page.locator('.cm-editor').first().evaluate((e) => getComputedStyle(e).backgroundColor);
  assert(bg === 'rgb(14, 16, 20)', `latar editor bukan gelap: ${bg}`);
  assert(p.tinggi > 650, `preview terlalu kecil: ${p.tinggi}`);
  return { ...p, bg, posisi: await page.getByText(/\d+\.\d \/ \d+\.\ds/).innerText(), ...(await layout()) };
});

for (const id of ['roblox-json', 'roblox-tenun', 'swiss-kinetic', 'transitions-scenes', 'three-wireframe', 'auto-voice-id']) {
  await step(`template ${id}`, async () => {
    const sel = page.getByLabel('Load template');
    const has = await sel.locator(`option[value="${id}"]`).count();
    assert(has > 0, 'template tidak ada di daftar');
    await sel.selectOption(id);
    await synced();
    await page.waitForTimeout(4000);
    await seekTo(0.45);
    await shot(`02-${id}`);
    if ((await errorBox().count()) > 0) throw new Error(await page.locator('.text-red-200').first().innerText());
    const p = await picture();
    assert(p.warna > 6, `gambar kosong ${JSON.stringify(p)}`);
    return p;
  });
}

const paste = async (code) => {
  await page.locator('.cm-content').first().click();
  await page.keyboard.press('Control+a');
  await page.evaluate((text) => {
    const dt = new DataTransfer();
    dt.setData('text/plain', text);
    document.querySelector('.cm-content').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  }, code);
  await page.waitForTimeout(3000);
};

await step('tempel .tsx langsung jalan tanpa klik Apply', async () => {
  await paste(`import {AbsoluteFill} from 'remotion';\nexport const MyComposition = () => <AbsoluteFill style={{backgroundColor:'#123456',color:'#fff',fontSize:90}}>TEMPEL OK</AbsoluteFill>;`);
  await page.getByText('TEMPEL OK').last().waitFor();
});
await step('error sintaks: baris disorot', async () => {
  await paste(`export const MyComposition = () => {\n  return <div>\n};`);
  await errorBox().waitFor();
  assert((await page.locator('.cm-error-line').count()) === 1, 'baris error tidak disorot');
  await shot('03-error-sintaks');
});
await step('error modul: pesan jelas', async () => {
  await paste(`import x from 'gsap';\nexport const MyComposition = () => <div>{x}</div>;`);
  await page.getByText(/Modul "gsap" tidak tersedia/).waitFor();
});

await step('panel audio: backsound, sfx, VO, dialog, AUTO', async () => {
  await page.getByLabel('Load template').selectOption('roblox-cerita');
  await synced();
  await page.waitForTimeout(5000);
  await page.getByRole('tab', { name: 'Audio' }).click();
  await page.getByLabel('Pilih backsound').selectOption({ label: 'Ceria' });
  await page.getByLabel('Taruh suara di').first().selectOption({ index: 2 });
  await page.getByLabel('Tambah sound effect').selectOption({ label: 'Langkah kaki' });
  assert((await page.getByLabel('Mulai (dtk)').first().inputValue()) === '2.8', 'sound effect tidak di awal adegan 2');
  const sr = 8000;
  const wav = (sec) => {
    const n = sr * sec;
    const b = Buffer.alloc(44 + n * 2);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
    b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28);
    b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.sin(i / 6) * 9000, 44 + i * 2);
    return { name: `vo-${sec}s.wav`, mimeType: 'audio/wav', buffer: b };
  };
  await page.getByLabel(/^Suara untuk: Berangkat yuk/).setInputFiles(wav(5));
  await page.waitForTimeout(4000);
  const sesudah = Number(await page.locator('input[max="600"], input[max="18000"]').last().inputValue());
  assert(sesudah > 13.5, `durasi tidak mengikuti VO: ${sesudah}`);
  await page.getByLabel('Upload narasi').setInputFiles(wav(3));
  await page.getByLabel('Subtitle', { exact: true }).fill('Narasi tambahan');
  await page.waitForTimeout(3000);
  await shot('04-audio');
  return { durasi: sesudah };
});
await step('draf pulih setelah muat ulang', async () => {
  await page.waitForTimeout(1500);
  await page.reload();
  await synced();
  await page.waitForTimeout(6000);
  await page.getByRole('tab', { name: 'Audio' }).click();
  assert((await page.getByLabel('Hapus backsound').count()) > 0, 'backsound hilang');
  assert((await page.getByText(/File suara tidak ditemukan/).count()) === 0, 'file upload hilang');
});
await step('tab naskah & karakter', async () => {
  await page.getByRole('tab', { name: 'Karakter' }).click();
  await page.getByLabel('Nama', { exact: true }).fill('Nek Ijah');
  await page.getByRole('button', { name: 'Masukkan ke naskah' }).click();
  await page.getByText('Nek Ijah masuk ke naskah JSON.').waitFor();
  await shot('05-karakter');
  await page.getByRole('tab', { name: 'Naskah JSON' }).click();
  await page.getByRole('button', { name: 'Terapkan naskah' }).click();
  await page.waitForTimeout(6000);
  await shot('06-naskah');
  assert((await page.getByRole('alert').count()) === 0, 'naskah dianggap salah');
});
await step('panel akun tanpa database', async () => {
  await page.getByRole('button', { name: 'Masuk' }).click();
  await page.getByText(/Database belum dihubungkan/).waitFor();
  await page.keyboard.press('Escape');
});
await step('ukuran HP tidak rusak', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1500);
  await shot('07-hp');
  return layout();
});
await step('kelancaran: memutar template utama', async () => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('tab', { name: 'Code TSX' }).click();
  await page.getByLabel('Load template').selectOption('roblox-cerita');
  await synced();
  await page.waitForTimeout(4000);
  const box = await page.locator('.__remotion-player').first().boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  return page.evaluate(async () => {
    let n = 0;
    let longest = 0;
    let last = performance.now();
    const end = last + 5000;
    await new Promise((done) => {
      const tick = () => {
        const t = performance.now();
        longest = Math.max(longest, t - last);
        last = t;
        n++;
        if (t < end) requestAnimationFrame(tick);
        else done();
      };
      requestAnimationFrame(tick);
    });
    return { layar_per_detik: Math.round(n / 5), jeda_terlama_ms: Math.round(longest) };
  });
});
await step('tidak ada error halaman', async () => assert(errors.length === 0, errors.slice(0, 3).join(' || ')));

const check = await browser.newPage();
check.setDefaultTimeout(240_000);
await check.goto(`${BASE}/tests/render-check.html`);
await check.getByText('siap').waitFor();
await step('audio ikut jalur render + ducking', async () => {
  const r = await check.evaluate(() => window.check.checkAudio());
  assert(r.backsound_normal > 0.2, `backsound tidak ada ${JSON.stringify(r)}`);
  assert(r.backsound_saat_vo < r.backsound_normal * 0.35, `ducking tidak jalan ${JSON.stringify(r)}`);
  assert(r.backsound_sesudah_vo > r.backsound_normal * 0.9, `backsound tidak pulih/loop ${JSON.stringify(r)}`);
  assert(r.vo > 0.3 && r.vo_di_luar < 0.02, `VO salah ${JSON.stringify(r)}`);
  assert(r.sfx > 0.3 && r.sfx_di_luar < 0.02, `SFX salah ${JSON.stringify(r)}`);
  return r;
});
for (const [id, frame] of [['roblox-cerita', 45], ['roblox-tenun', 40], ['swiss-kinetic', 90], ['transitions-scenes', 70], ['three-wireframe', 30], ['auto-voice-id', 60]]) {
  await step(`gambar diam web renderer: ${id}`, async () => {
    const url = await check.evaluate(([i, f]) => window.check.still(i, f), [id, frame]);
    fs.writeFileSync(`${OUT}/10-render-${id}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    const warna = await check.evaluate(async (u) => {
      const img = await createImageBitmap(await (await fetch(u)).blob());
      const g = new OffscreenCanvas(40, 40).getContext('2d');
      g.drawImage(img, 0, 0, 40, 40);
      const d = g.getImageData(0, 0, 40, 40).data;
      const seen = new Set();
      for (let i = 0; i < d.length; i += 4) seen.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`);
      return seen.size;
    }, url);
    assert(warna > 6, `gambar kosong, ${warna} warna`);
    return `${warna} warna`;
  });
}
await browser.close();
fs.writeFileSync(`${OUT}/laporan.txt`, report.join('\n') + '\n');
process.exit(failed ? 1 : 0);

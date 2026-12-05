import './style.css';
import { t, getLang, setLang, hasStoredLang, type Lang } from './i18n';
import iUpload from '@fluentui/svg-icons/icons/arrow_upload_24_regular.svg?raw';
import iDoc from '@fluentui/svg-icons/icons/document_24_regular.svg?raw';
import iDownload from '@fluentui/svg-icons/icons/arrow_download_24_regular.svg?raw';
import iClose from '@fluentui/svg-icons/icons/dismiss_24_regular.svg?raw';
import iGlobe from '@fluentui/svg-icons/icons/globe_24_regular.svg?raw';
import iCheck from '@fluentui/svg-icons/icons/checkmark_circle_24_filled.svg?raw';
import iWarn from '@fluentui/svg-icons/icons/warning_24_regular.svg?raw';
import iFlash from '@fluentui/svg-icons/icons/flash_24_regular.svg?raw';
import iShield from '@fluentui/svg-icons/icons/shield_checkmark_24_regular.svg?raw';
import iReset from '@fluentui/svg-icons/icons/arrow_reset_24_regular.svg?raw';
import iLogo from '@fluentui/svg-icons/icons/storage_24_filled.svg?raw';
import iDice from '@fluentui/svg-icons/icons/data_bar_vertical_24_regular.svg?raw';

const ico = (svg: string) => svg.replace(/fill="[^"]*"/g, 'fill="currentColor"');
const UNITS: Record<string, number> = { KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 };
const PRESETS: [string, string][] = [['100', 'MB'], ['500', 'MB'], ['1', 'GB'], ['5', 'GB'], ['10', 'GB']];
const CHUNK = 8 * 1024 * 1024;
const FALLBACK_MAX = 2 * 1024 ** 3;

type Phase = 'lang' | 'idle' | 'running' | 'done';
const S = {
  phase: (hasStoredLang() ? 'idle' : 'lang') as Phase,
  file: null as File | null,
  size: '1', unit: 'GB', mode: 'zeros' as 'zeros' | 'random',
  err: '', cancel: false, saved: '', blobUrl: '', finalSize: 0,
};

const app = document.getElementById('app')!;
const fmt = (n: number) => {
  const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(i ? 2 : 0)} ${u[i]}`;
};
const targetBytes = () => Math.round(parseFloat(S.size.replace(',', '.')) * UNITS[S.unit]);
const outName = (n: string) => { const i = n.lastIndexOf('.'); return i > 0 ? `${n.slice(0, i)}-inflated${n.slice(i)}` : `${n}-inflated`; };
const rnd = (n: number) => { const b = new Uint8Array(n); for (let o = 0; o < n; o += 65536) crypto.getRandomValues(b.subarray(o, Math.min(o + 65536, n))); return b; };

function header(): string {
  return `<header class="top"><div class="brand"><span class="logo">${ico(iLogo)}</span><span>Inflate File By Nexoz : https://discord.gg/JcZA4p2BHk</span></div>
  <button class="ghost" data-a="toggleLang" aria-label="Language">${ico(iGlobe)}<span>${getLang() === 'en' ? 'English' : 'Français'}</span></button></header>`;
}

function langScreen(): string {
  return `<main class="center"><div class="langcard">
    <span class="logo big">${ico(iLogo)}</span>
    <h1>Choose your language<br><small>Choisis ta langue</small></h1>
    <div class="langs">
      <button class="lang" data-a="lang" data-v="en"><b>English</b><span>US</span></button>
      <button class="lang" data-a="lang" data-v="fr"><b>Français</b><span>FR</span></button>
    </div></div></main>`;
}

function mainScreen(): string {
  const f = S.file;
  const running = S.phase === 'running';
  let body = '';
  if (S.phase === 'done') {
    body = `<section class="card done">
      <span class="okico">${ico(iCheck)}</span>
      <h2>${t('ready')}</h2>
      <p class="muted">${S.blobUrl ? '' : t('savedTo', { name: S.saved })}</p>
      <div class="stats"><div><span>${t('original')}</span><b>${fmt(f!.size)}</b></div><div><span>${t('newSize')}</span><b class="acc">${fmt(S.finalSize)}</b></div></div>
      ${S.blobUrl ? `<a class="btn primary" href="${S.blobUrl}" download="${S.saved}">${ico(iDownload)}${t('download')}</a>` : ''}
      <button class="btn" data-a="reset">${ico(iReset)}${t('another')}</button></section>`;
  } else if (!f) {
    body = `<label class="drop" id="drop"><input type="file" id="file" hidden />
      <span class="dropico">${ico(iUpload)}</span><b>${t('drop')}</b><span class="muted">${t('dropSub')}</span></label>`;
  } else {
    body = `<section class="card">
      <div class="filerow"><span class="fico">${ico(iDoc)}</span><div class="fmeta"><b title="${f.name}">${f.name}</b><span class="muted">${t('original')} · ${fmt(f.size)}</span></div>
      ${running ? '' : `<button class="icon" data-a="remove" aria-label="${t('remove')}">${ico(iClose)}</button>`}</div>
      <div class="field"><label>${t('target')}</label>
        <div class="sizerow"><input id="size" inputmode="decimal" value="${S.size}" ${running ? 'disabled' : ''} />
        <select id="unit" ${running ? 'disabled' : ''}>${Object.keys(UNITS).map(u => `<option ${u === S.unit ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
        <div class="chips"><span class="muted">${t('presets')}</span>${PRESETS.map(([v, u]) => `<button class="chip" data-a="preset" data-v="${v}" data-u="${u}" ${running ? 'disabled' : ''}>${v} ${u}</button>`).join('')}</div>
      </div>
      <div class="field"><label>${t('fill')}</label><div class="modes">
        <button class="mode ${S.mode === 'zeros' ? 'on' : ''}" data-a="mode" data-v="zeros" ${running ? 'disabled' : ''}>${ico(iFlash)}<b>${t('zeros')}</b><span>${t('zerosSub')}</span></button>
        <button class="mode ${S.mode === 'random' ? 'on' : ''}" data-a="mode" data-v="random" ${running ? 'disabled' : ''}>${ico(iDice)}<b>${t('random')}</b><span>${t('randomSub')}</span></button></div></div>
      ${S.err ? `<div class="err">${ico(iWarn)}<span>${S.err}</span></div>` : ''}
      ${running
        ? `<div class="prog"><div class="bar"><i id="bar"></i></div><div class="progrow"><b id="pct">0%</b><span class="muted" id="spd">${t('inflating')}</span></div>
           <button class="btn" data-a="cancel">${ico(iClose)}${t('cancel')}</button></div>`
        : `<button class="btn primary" data-a="inflate">${ico(iUpload)}${t('inflate')}</button>`}
    </section>`;
  }
  return `<main class="center"><div class="stack"><h1 class="hero">${t('tagline')}</h1>${body}
    <p class="privacy">${ico(iShield)}${t('privacy')}</p></div></main>`;
}

function render() {
  app.innerHTML = S.phase === 'lang' ? langScreen() : header() + mainScreen();
  const file = document.getElementById('file') as HTMLInputElement | null;
  file?.addEventListener('change', () => file.files?.[0] && pick(file.files[0]));
  const drop = document.getElementById('drop');
  drop?.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop?.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop?.addEventListener('drop', e => { e.preventDefault(); const f = (e as DragEvent).dataTransfer?.files[0]; if (f) pick(f); });
  document.getElementById('size')?.addEventListener('input', e => { S.size = (e.target as HTMLInputElement).value; });
  document.getElementById('unit')?.addEventListener('change', e => { S.unit = (e.target as HTMLSelectElement).value; });
}

function pick(f: File) { S.file = f; S.err = ''; render(); }

function progress(done: number, total: number, t0: number) {
  const pct = Math.min(100, (done / total) * 100);
  const bar = document.getElementById('bar'); if (bar) bar.style.width = pct + '%';
  const p = document.getElementById('pct'); if (p) p.textContent = pct.toFixed(1) + '%';
  const s = document.getElementById('spd');
  if (s) s.textContent = `${t('speed')}: ${fmt(done / Math.max(0.001, (performance.now() - t0) / 1000))}/s · ${fmt(done)} / ${fmt(total)}`;
}

async function inflate() {
  const f = S.file; if (!f) { S.err = t('errNoFile'); return render(); }
  const target = targetBytes();
  if (!isFinite(target) || target <= 0) { S.err = t('errNumber'); return render(); }
  if (target <= f.size) { S.err = t('errSmaller', { size: fmt(f.size) }); return render(); }
  const picker = (window as any).showSaveFilePicker;
  if (!picker && target > FALLBACK_MAX) { S.err = t('errFallback'); return render(); }

  S.err = ''; S.cancel = false; S.phase = 'running'; S.saved = outName(f.name); S.blobUrl = ''; render();
  const t0 = performance.now();
  const zero = new Uint8Array(CHUNK);
  const chunk = (n: number) => (S.mode === 'random' ? rnd(n) : n === CHUNK ? zero : zero.subarray(0, n));
  try {
    let done = f.size;
    if (picker) {
      const handle = await picker({ suggestedName: S.saved });
      S.saved = handle.name ?? S.saved;
      S.phase = 'running'; render();
      const w = await handle.createWritable();
      await w.write(f);
      while (done < target) {
        if (S.cancel) { await w.abort(); S.phase = 'idle'; return render(); }
        const n = Math.min(CHUNK, target - done);
        await w.write(chunk(n)); done += n; progress(done, target, t0);
      }
      await w.close();
    } else {
      const parts: BlobPart[] = [f];
      while (done < target) {
        if (S.cancel) { S.phase = 'idle'; return render(); }
        const n = Math.min(CHUNK, target - done);
        parts.push(S.mode === 'random' ? rnd(n) : zero.slice(0, n)); done += n; progress(done, target, t0);
        await new Promise(r => setTimeout(r));
      }
      S.blobUrl = URL.createObjectURL(new Blob(parts));
    }
    S.finalSize = target; S.phase = 'done';
  } catch (e: any) {
    S.phase = 'idle';
    if (e?.name !== 'AbortError') S.err = t('errGeneric', { msg: e?.message ?? String(e) });
  }
  render();
}

app.addEventListener('click', e => {
  const el = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null; if (!el) return;
  const d = el.dataset;
  switch (d.a) {
    case 'lang': setLang(d.v as Lang); S.phase = 'idle'; break;
    case 'toggleLang': setLang(getLang() === 'en' ? 'fr' : 'en'); break;
    case 'preset': S.size = d.v!; S.unit = d.u!; break;
    case 'mode': S.mode = d.v as 'zeros' | 'random'; break;
    case 'remove': S.file = null; S.err = ''; break;
    case 'cancel': S.cancel = true; return;
    case 'inflate': return void inflate();
    case 'reset': if (S.blobUrl) URL.revokeObjectURL(S.blobUrl); S.file = null; S.blobUrl = ''; S.phase = 'idle'; break;
  }
  render();
});

document.documentElement.lang = getLang();
render();

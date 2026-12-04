// capture_source.mjs <spec.json> <outDir>
// Opens each source page in real Chrome, closes banners, finds the exact line, captures:
//   scroll frames (real page scroll), then a plain + a highlighted still at the final position,
//   plus the highlight's line rectangles. render_source.py turns that into the clip.
// Text is never changed: the highlight is a CSS Custom Highlight (no DOM edit).
import { chromium } from '/Users/arish/naah/node_modules/playwright/index.mjs';
import fs from 'fs';

const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const OUT = process.argv[3];
const VW = 1280, VH = 720, DPR = 3;

const DISMISS = [/continue without agreeing/i, /^reject all$/i, /^reject$/i, /^decline/i, /necessary only/i,
  /^only necessary/i, /^i (do not|don't) agree/i, /^no,? thanks/i, /^close$/i, /^no thanks$/i, /^not now$/i, /^maybe later$/i, /^accept all$/i, /^agree and close$/i, /^accept$/i, /^got it$/i, /^ok$/i];

async function dismiss(page) {
  for (let round = 0; round < 3; round++) {
    let clicked = false;
    for (const fr of page.frames()) {
      for (const re of DISMISS) {
        const b = fr.getByRole('button', { name: re }).first();
        try { if (await b.isVisible({ timeout: 300 })) { await b.click({ timeout: 2000 }); clicked = true; await page.waitForTimeout(800); break; } } catch {}
        const l = fr.getByRole('link', { name: re }).first();
        try { if (await l.isVisible({ timeout: 200 })) { await l.click({ timeout: 2000 }); clicked = true; await page.waitForTimeout(800); break; } } catch {}
      }
    }
    if (!clicked) break;
  }
}

async function cleanup(page, hideSel) {
  await page.addStyleTag({ content: `
    ::highlight(src-hl){ background-color:#ffe033; color:#111; }
    ${hideSel ? hideSel + '{display:none !important}' : ''}
    html{scroll-behavior:auto !important; scrollbar-width:none !important} ::-webkit-scrollbar{display:none !important; width:0 !important}` });
  // 1) ad slots and promo banners (by class/id token; article text is never touched)
  await page.evaluate(() => {
    const AD = /(^|[-_\s])(ad|ads|advert\w*|adslot|dfp|gpt|skybox|google_ads\w*|teads|outbrain|taboola|TopBanner\w*|MembershipTopBanner\w*|TopNotchBanner\w*|newsletter-?promo)($|[-_\s])/i;
    for (const el of document.querySelectorAll('body *')) {
      const tag = (el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : '');
      if (!AD.test(tag) || el.querySelector('h1, article p')) continue;
      el.style.setProperty('display', 'none', 'important');
    }
  });
  await page.waitForTimeout(400);
  // 2) floating boxes over the article (pop-ups, prompts, sticky video): hidden; site headers kept
  await page.evaluate(() => {
    const sweep = () => { for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el);
      if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const isHeader = r.top <= 200 && r.height < 170 && r.width > innerWidth * 0.8;
      if (!isHeader) el.style.setProperty('display', 'none', 'important');
    } };
    sweep(); clearInterval(window.__sweep); window.__sweep = setInterval(sweep, 100);
  });
}

async function wakeAndClean(page, hideSel) {
  // scroll through once so lazy pop-ups (push-notification prompts, paywall nags) appear, then close them
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < Math.min(h, 6000); y += 600) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(250); }
  await page.waitForTimeout(2500);
  await dismiss(page);
  await cleanup(page, hideSel);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(1500);
  await dismiss(page);
  await cleanup(page, hideSel);
}

// find `phrase` in visible text (whitespace/quote-insensitive) → Range
const FIND = (phrase) => {
  const norm = (s) => s.replace(/[‘’‛]/g, "'").replace(/[“”„]/g, '"').replace(/[‐-—]/g, '-').replace(/ /g, ' ');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => { const p = n.parentElement; if (!p) return 2; const cs = getComputedStyle(p); return cs.display === 'none' || cs.visibility === 'hidden' || /SCRIPT|STYLE|NOSCRIPT/.test(p.tagName) ? 2 : 1; } });
  let text = '', map = [];
  for (let n; (n = walker.nextNode());) {
    const t = norm(n.data);
    for (let i = 0; i < t.length; i++) {
      const c = /\s/.test(t[i]) ? ' ' : t[i];
      if (c === ' ' && text.endsWith(' ')) continue;
      text += c; map.push([n, i]);
    }
  }
  const want = norm(phrase).replace(/\s+/g, ' ');
  const hits = []; let k = -1;
  while ((k = text.indexOf(want, k + 1)) >= 0) hits.push(k);
  if (!hits.length) return null;
  // first hit that is actually rendered
  for (const h of hits) {
    const r = document.createRange();
    const [n0, i0] = map[h], [n1, i1] = map[h + want.length - 1];
    r.setStart(n0, i0); r.setEnd(n1, i1 + 1);
    if (r.getClientRects().length) return r;
  }
  return null;
};

const browser = await chromium.launch({ channel: 'chrome', headless: false, args: [`--window-size=${VW + 40},${VH + 160}`] });
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR, locale: 'en-GB' });
const report = {};

for (const job of spec) {
  const dir = `${OUT}/${job.id}`; fs.mkdirSync(dir, { recursive: true });
  const page = await ctx.newPage();
  const rep = { id: job.id, url: job.url };
  try {
    await page.goto(job.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    await dismiss(page);
    await page.waitForTimeout(1200);
    await wakeAndClean(page, job.hide);
    rep.title = await page.title();
    rep.finalUrl = page.url();

    if (job.mode === 'headline') {            // montage still: top of the article, no highlight
      if (job.scrollTo) await page.evaluate((y) => scrollTo(0, y), job.scrollTo);
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${dir}/still.png` });
      rep.ok = true;
    } else {
      // locate the line
      await page.evaluate(`window.__FIND = ${FIND.toString()}`);
      const found = await page.evaluate((ph) => {
        const r = window.__FIND(ph); if (!r) return null;
        window.__R = r;
        const b = r.getBoundingClientRect();
        return { top: b.top + scrollY, bottom: b.bottom + scrollY, text: r.toString() };
      }, job.highlight);
      if (!found) { rep.ok = false; rep.error = 'line not found on page'; throw new Error(rep.error); }
      rep.matched = found.text;
      const maxY = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      // final position: keep headline/outlet if the line already fits in the top view, else centre the line at 55 %
      let yEnd = found.bottom < VH * 0.82 ? 0 : Math.round(found.top - VH * 0.5);
      yEnd = Math.max(0, Math.min(maxY, yEnd));
      const yStart = Math.max(0, yEnd - (job.scrollFrom ?? 260));
      rep.yStart = yStart; rep.yEnd = yEnd;
      // scroll frames: real page scroll, eased, `scrollFrames` frames (none if already at top)
      const nS = yEnd > yStart ? (job.scrollFrames ?? 15) : 0;
      rep.scrollFrames = nS;
      for (let i = 0; i <= nS; i++) {
        const t = nS ? i / nS : 1, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        await page.evaluate((y) => scrollTo(0, y), Math.round(yStart + (yEnd - yStart) * e));
        await page.waitForTimeout(i === 0 ? 900 : 60);
        await page.screenshot({ path: `${dir}/scroll_${String(i).padStart(3, '0')}.png` });
      }
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${dir}/plain.png` });
      const rects = await page.evaluate(() => {
        CSS.highlights.set('src-hl', new Highlight(window.__R));
        // merge client rects into visual lines
        const rs = [...window.__R.getClientRects()].filter(r => r.width > 1 && r.height > 4).sort((a, b) => a.top - b.top || a.left - b.left);
        const lines = [];
        for (const r of rs) {
          const L = lines.find(l => Math.abs(l.cy - (r.top + r.bottom) / 2) < r.height * 0.5);
          if (L) { L.x0 = Math.min(L.x0, r.left); L.x1 = Math.max(L.x1, r.right); L.y0 = Math.min(L.y0, r.top); L.y1 = Math.max(L.y1, r.bottom); }
          else lines.push({ x0: r.left, x1: r.right, y0: r.top, y1: r.bottom, cy: (r.top + r.bottom) / 2 });
        }
        return lines;
      });
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${dir}/hl.png` });
      rep.lines = rects; rep.ok = true;
    }
    rep.text = (await page.evaluate(() => document.body.innerText)).slice(0, 20000);
  } catch (e) { rep.ok = false; rep.error = rep.error || e.message.split('\n')[0]; }
  fs.writeFileSync(`${dir}/capture.json`, JSON.stringify({ ...rep, dpr: DPR, vw: VW, vh: VH }, null, 1));
  report[job.id] = { ok: rep.ok, error: rep.error, matched: rep.matched, y: [rep.yStart, rep.yEnd] };
  console.log(job.id, JSON.stringify(report[job.id]));
  await page.close();
}
await browser.close();

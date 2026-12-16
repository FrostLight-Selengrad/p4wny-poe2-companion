// ── Price check: hotkey → copy hovered item → official trade API → popup ────
// Like Exiled Exchange 2: PoE2 puts the hovered item's text on the clipboard on Ctrl+C.
// Trade requests run inside a hidden pathofexile.com page (own session), so they behave
// exactly like the trade website in a browser, and a login there gives account rate limits.
const { BrowserWindow, ipcMain, clipboard, screen, shell, Menu } = require('electron');
const { itemText } = require('./macos');
const { installPanel, windowOptions } = require('./overlay');
const path = require('path');
const fs = require('fs');

const ORIGIN = 'https://www.pathofexile.com';
const PARTITION = 'persist:poetrade';

module.exports = function setupPriceCheck({ app, getSettings, saveSettings, preload, rendererDir, toast }) {
  // Read only explicitly copied items. No keyboard simulation.
  const logFile = path.join(app.getPath('userData'), 'pricecheck.log');
  function log(...a) {
    try {
      const line = new Date().toISOString() + ' ' + a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n';
      const st = fs.existsSync(logFile) ? fs.statSync(logFile) : null;
      if (st && st.size > 256 * 1024) fs.writeFileSync(logFile, line); else fs.appendFileSync(logFile, line);
    } catch {}
  }
  // "Item Class: Skill Gems / Support Gems / Meta Gems" → the gem's name (uncut gems have no skill yet)
  function gemName(t) {
    const L = String(t || '').replace(/\r/g, '').split('\n').map((l) => l.trim());
    if (!/^Item Class: (Skill|Support|Meta) Gems$/.test(L[0] || '')) return '';
    const n = L.slice(1).find((l) => l && !/^Rarity:/.test(l)) || '';
    return /^uncut /i.test(n) || n.startsWith('---') ? '' : n;
  }
  async function readClip() {
    try { return itemText(await clipboard.readText()); }
    catch { return null; }
  }

  // ── 2. hidden trade page that sends the requests ─────────────────────────────
  let tradeWin = null, tradeReady = null, idleT = null;
  function tradePage() {
    clearTimeout(idleT); idleT = setTimeout(() => { if (tradeWin && !tradeWin.isDestroyed()) tradeWin.destroy(); tradeWin = null; tradeReady = null; }, 20 * 60 * 1000);
    if (tradeReady && tradeWin && !tradeWin.isDestroyed()) return tradeReady;
    tradeWin = new BrowserWindow({ show: false, width: 400, height: 300, webPreferences: { partition: PARTITION, sandbox: true, contextIsolation: true, nodeIntegration: false } });
    tradeWin.webContents.setUserAgent(app.userAgentFallback.replace(/ Electron\/\S+/, '').replace(/ (?:p4wny-poe2-companion|P4wny PoE2 Companion)\/\S+/gi, ''));
    tradeWin.webContents.setAudioMuted(true);
    tradeReady = tradeWin.loadURL(ORIGIN + '/api/trade2/data/leagues').then(() => true, (e) => { tradeReady = null; throw e; });
    return tradeReady;
  }
  // rate limits from the response headers, e.g. "5:10:60,15:60:300" (hits:period:penalty) with state "1:10:0,…"
  const limits = { search: { until: 0, rules: [], hist: [] }, fetch: { until: 0, rules: [], hist: [] } };
  function noteLimits(kind, h, status) {
    const L = limits[kind]; L.hist.push(Date.now());
    const rules = (h['x-rate-limit-ip'] || h['x-rate-limit-account'] || '').split(',').filter(Boolean).map((r) => r.split(':').map(Number));
    if (rules.length) L.rules = rules;
    const state = (h['x-rate-limit-ip-state'] || h['x-rate-limit-account-state'] || '').split(',').filter(Boolean).map((r) => r.split(':').map(Number));
    for (const s of state) if (s[2] > 0) L.until = Math.max(L.until, Date.now() + s[2] * 1000);
    if (status === 429) L.until = Math.max(L.until, Date.now() + (+h['retry-after'] || 60) * 1000);
  }
  function waitFor(kind) { // ms to wait before the next request stays inside every rule
    const L = limits[kind], now = Date.now(); let w = Math.max(0, L.until - now);
    L.hist = L.hist.filter((t) => now - t < 3600e3);
    for (const [hits, period] of L.rules) {
      const recent = L.hist.filter((t) => now - t < period * 1000);
      if (recent.length >= hits) w = Math.max(w, recent[recent.length - hits] + period * 1000 - now + 50);
    }
    return w;
  }
  const STUB = process.env.P4_TRADE_STUB ? JSON.parse(fs.readFileSync(process.env.P4_TRADE_STUB, 'utf8')) : null;
  async function tradeCall(kind, url, body) {
    if (STUB) { const k = url.includes('/search/') ? 'search' : url.includes('/fetch/') ? 'fetch' : url.split('/').pop(); return STUB[k] ? { ok: true, data: STUB[k] } : { ok: false, error: 'stub: ' + k }; }
    const w = waitFor(kind);
    if (w > 4000) return { ok: false, limited: Math.ceil(w / 1000), error: `Trade site limit reached, wait ${Math.ceil(w / 1000)} s` };
    if (w) await new Promise((r) => setTimeout(r, w));
    try { await tradePage(); } catch (e) { return { ok: false, error: 'Could not reach pathofexile.com: ' + (e.message || e) }; }
    const js = `(async () => { try {
      const r = await fetch(${JSON.stringify(url)}, ${body ? `{ method: 'POST', headers: { 'content-type': 'application/json' }, body: ${JSON.stringify(JSON.stringify(body))} }` : '{}'});
      const h = {}; r.headers.forEach((v, k) => { if (k.startsWith('x-rate') || k === 'retry-after') h[k] = v; });
      let j = null; try { j = await r.json(); } catch {}
      return { status: r.status, h, j };
    } catch (e) { return { status: 0, error: String(e) }; } })()`;
    const r = await tradeWin.webContents.executeJavaScript(js, true);
    if (r.status) noteLimits(kind, r.h || {}, r.status);
    if (r.status === 429) return { ok: false, limited: Math.ceil(waitFor(kind) / 1000), error: 'Trade site limit reached, wait a moment' };
    if (!r.status) return { ok: false, error: r.error || 'Network error' };
    if (r.status >= 400 || r.j?.error) return { ok: false, error: r.j?.error?.message || `Trade site HTTP ${r.status}` };
    return { ok: true, data: r.j };
  }

  // static trade data (stats, items, leagues): cached on disk for a day
  const dataDir = path.join(app.getPath('userData'), 'trade');
  const dataMem = new Map();
  async function tradeData(name) {
    if (!/^(stats|items|leagues|filters|static)$/.test(name)) return { ok: false, error: 'bad name' };
    if (dataMem.has(name)) return { ok: true, data: dataMem.get(name) };
    const file = path.join(dataDir, name + '.json');
    let st = null; try { st = fs.statSync(file); } catch {}
    if (st && Date.now() - st.mtimeMs < 24 * 3600e3) { try { const d = JSON.parse(fs.readFileSync(file, 'utf8')); dataMem.set(name, d); return { ok: true, data: d }; } catch {} }
    const r = await tradeCall('fetch', ORIGIN + '/api/trade2/data/' + name);
    if (r.ok) { dataMem.set(name, r.data); try { fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(r.data)); } catch {} return r; }
    if (st) { try { const d = JSON.parse(fs.readFileSync(file, 'utf8')); dataMem.set(name, d); return { ok: true, data: d, stale: true }; } catch {} }
    return r;
  }
  // poe.ninja league name ("Forbidden Rites", "forbiddenrites"…) → trade league id
  async function tradeLeague() {
    const want = String(getSettings().tradeLeague || getSettings().league || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const r = await tradeData('leagues'); const ls = r.ok ? r.data.result.map((l) => l.id) : [];
    return ls.find((l) => l.toLowerCase().replace(/[^a-z0-9]/g, '') === want) || ls.find((l) => !/^(hc |hardcore|standard)/i.test(l)) || 'Standard';
  }
  async function search(query, league) {
    league = league || await tradeLeague();
    const s = await tradeCall('search', `${ORIGIN}/api/trade2/search/poe2/${encodeURIComponent(league)}`, query);
    if (!s.ok) return { ...s, league };
    const ids = (s.data.result || []).slice(0, 10);
    let listings = [];
    if (ids.length) {
      const f = await tradeCall('fetch', `${ORIGIN}/api/trade2/fetch/${ids.join(',')}?query=${s.data.id}`);
      if (f.ok) listings = (f.data.result || []).filter(Boolean).map((x) => ({
        price: x.listing?.price || null, indexed: x.listing?.indexed, account: x.listing?.account?.name, online: !!x.listing?.account?.online,
        name: x.item?.name, base: x.item?.typeLine, ilvl: x.item?.ilvl, dps: x.item?.extended?.dps ? Math.round(x.item.extended.dps) : 0, level: (x.item?.properties || []).find((p) => p.name === 'Level')?.values?.[0]?.[0] || '', quality: (x.item?.properties || []).find((p) => /Quality/.test(p.name))?.values?.[0]?.[0] || '', icon: x.item?.icon, corrupted: !!x.item?.corrupted,
        mods: [...(x.item?.implicitMods || []), ...(x.item?.runeMods || []), ...(x.item?.explicitMods || [])].map((m) => (typeof m === 'string' ? m : m.description || '').replace(/\[([^\]|]*\|)?([^\]]*)\]/g, '$2')).filter(Boolean)
      }));
    }
    return { ok: true, league, id: s.data.id, total: s.data.total, listings, url: `${ORIGIN}/trade2/search/poe2/${encodeURIComponent(league)}/${s.data.id}` };
  }

  // ── 3. popup window ──────────────────────────────────────────────────────────
  let pcWin = null, pending = null, panel = null;
  let ready = false, subscribed = false, through = false, sampleMode = false;
  function dismiss() {
    pending = null;
    if (pcWin && !pcWin.isDestroyed() && pcWin.isVisible()) pcWin.hide();
  }
  function passThrough(on) {
    through = on;
    panel?.passThrough(on);
  }
  function showPopup(text, sample = false) {
    // Separate renderer lifetimes keep demo data and async market responses apart.
    if (pcWin && sample !== sampleMode) pcWin.destroy();
    sampleMode = sample;
    const S = getSettings();
    const cur = screen.getCursorScreenPoint(), wa = screen.getDisplayNearestPoint(cur).workArea;
    const size = S.pcSize || S.pcBounds;
    const width = Math.min(size?.width || 440, wa.width - 16);
    const height = Math.min(size?.height || 640, wa.height - 16);
    // Keep the copied item under the pointer accessible near the right screen edge too.
    const side = cur.x + 24 + width <= wa.x + wa.width - 8 ? cur.x + 24 : cur.x - width - 24;
    const x = Math.max(wa.x + 8, side);
    const y = Math.min(Math.max(wa.y + 8, cur.y - 120), wa.y + wa.height - height - 8);
    const b = S.pcRemember && S.pcBounds || { x, y, width, height };
    pending = { text, league: S.league || '' };
    if (pcWin && !pcWin.isDestroyed()) {
      pcWin.setBounds(b);
      if (subscribed) pcWin.webContents.send('price:item', pending);
      if (ready) pcWin.showInactive();
      return;
    }
    const popup = pcWin = new BrowserWindow({
      ...b, ...windowOptions, minWidth: 340, minHeight: 300, backgroundColor: '#15120e',
      skipTaskbar: true, title: 'Price check — P4wny Companion',
      webPreferences: { preload, contextIsolation: true, nodeIntegration: false, sandbox: true }
    });
    panel = installPanel(popup, screen, { keepGameCursor: S.keepGameCursor });
    if (through) panel.passThrough(true);
    popup.once('ready-to-show', () => {
      ready = true;
      if (through) popup.webContents.send('clickthrough', true);
      if (pending) popup.showInactive();
    });
    popup.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
    let saveT = null;
    const remember = () => {
      const bounds = popup.getBounds();
      const S = getSettings();
      S.pcSize = { width: bounds.width, height: bounds.height };
      if (S.pcRemember) S.pcBounds = bounds;
      clearTimeout(saveT);
      saveT = setTimeout(saveSettings, 400);
    };
    popup.on('resize', remember);
    popup.on('moved', () => { if (getSettings().pcRemember) remember(); });
    popup.on('blur', () => {
      if (!through && !panel?.releasingFocus() && pending && getSettings().pcCloseOnBlur !== false && !popup.webContents.isDevToolsOpened()) dismiss();
    });
    popup.on('closed', () => {
      pcWin = panel = pending = null;
      ready = subscribed = false;
    });
    popup.loadFile(path.join(rendererDir, 'pricecheck.html'), { query: { mode: sample ? 'sample' : 'live' } });
  }

  // in-app trade site window (same session as the requests → log in once, whisper from there)
  let siteWin = null;
  function openSite(url) {
    if (!/^https:\/\/(www\.)?pathofexile\.com\//.test(url)) return;
    // Cloudflare's "are you human" check loops inside embedded browsers, so the trade site opens in your normal browser
    if (getSettings().tradeInApp !== true) { dismiss(); shell.openExternal(url); return; }
    if (siteWin && !siteWin.isDestroyed()) { siteWin.loadURL(url); siteWin.show(); siteWin.focus(); return; }
    const b = getSettings().tradeBounds || { width: 1200, height: 860 };
    siteWin = new BrowserWindow({ ...b, minWidth: 500, minHeight: 400, title: 'PoE2 Trade — P4wny Companion', backgroundColor: '#101014', webPreferences: { partition: PARTITION, sandbox: true, contextIsolation: true, nodeIntegration: false } });
    siteWin.webContents.setUserAgent(app.userAgentFallback.replace(/ Electron\/\S+/, '').replace(/ (?:p4wny-poe2-companion|P4wny PoE2 Companion)\/\S+/gi, ''));
    siteWin.webContents.session.setPermissionRequestHandler((_wc, _p, cb) => cb(false));
    const pinItem = { label: '📌 Keep on top', type: 'checkbox', checked: false, click: (m) => siteWin.setAlwaysOnTop(m.checked, m.checked ? 'screen-saver' : undefined) };
    siteWin.setMenu(Menu.buildFromTemplate([
      { label: '← Back', click: () => siteWin.webContents.navigationHistory.canGoBack() && siteWin.webContents.navigationHistory.goBack() },
      { label: '⟳ Reload', click: () => siteWin.webContents.reload() }, pinItem,
      { label: '↗ Open in browser', click: () => shell.openExternal(siteWin.webContents.getURL()) }
    ]));
    siteWin.webContents.setWindowOpenHandler(({ url: u }) => { shell.openExternal(u); return { action: 'deny' }; });
    let saveT = null;
    const remember = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (siteWin && !siteWin.isDestroyed()) { getSettings().tradeBounds = siteWin.getBounds(); saveSettings(); } }, 400); };
    siteWin.on('moved', remember); siteWin.on('resized', remember);
    siteWin.on('closed', () => { siteWin = null; });
    siteWin.loadURL(url);
  }

  // ── poe.ninja builds for a skill gem, scrolled to "<skill> linked gems" ─────────
  // Opens poe.ninja's own page (no scraping of their protected API): always current, and visits count for them.
  let ninjaWin = null;
  const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  function openNinjaBuilds(skill) {
    skill = String(skill || '').trim(); if (!skill || skill.length > 80) return;
    const league = slug(getSettings().league) || 'standard';
    const url = `https://poe.ninja/poe2/builds/${league}?skills=${encodeURIComponent(skill).replace(/%20/g, '+')}`;
    const find = `(() => new Promise((done) => {
      let n = 0; const want = ${JSON.stringify(skill.toLowerCase() + ' linked gems')};
      const t = setInterval(() => {
        const el = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,div,span,header,p')].find((e) => e.children.length === 0 && e.textContent.trim().toLowerCase() === want);
        if (el || ++n > 60) {
          clearInterval(t);
          if (el) { const box = el.closest('section,article,div') || el; box.scrollIntoView({ block: 'center' }); box.style.outline = '2px solid #e8c27a'; box.style.outlineOffset = '4px'; box.style.borderRadius = '6px'; setTimeout(() => (box.style.outline = ''), 4000); }
          done(!!el);
        }
      }, 250);
    }))()`;
    const go = () => ninjaWin.webContents.executeJavaScript(find, true).catch(() => {});
    const watchCf = () => {
      let n = 0; const w = ninjaWin;
      const t = setInterval(() => {
        if (!w || w.isDestroyed()) return clearInterval(t);
        const title = w.webContents.getTitle() || '';
        if (!/just a moment|attention required|verify you are human/i.test(title)) { if (++n > 3) clearInterval(t); return; }
        if (++n >= 12) { clearInterval(t); log('poe.ninja blocked by Cloudflare → normal browser'); const u = w.webContents.getURL(); w.destroy(); shell.openExternal(u || url); toast('poe.ninja wanted a human check — opened it in your browser instead'); }
      }, 1000);
    };
    if (getSettings().ninjaInApp === false) { shell.openExternal(url); return; }
    if (ninjaWin && !ninjaWin.isDestroyed()) { ninjaWin.loadURL(url); ninjaWin.webContents.once('did-finish-load', go); ninjaWin.show(); ninjaWin.focus(); watchCf(); return; }
    const b = getSettings().ninjaBounds || { width: 1150, height: 860 };
    ninjaWin = new BrowserWindow({ ...b, minWidth: 500, minHeight: 400, alwaysOnTop: true, title: 'poe.ninja builds — P4wny Companion', backgroundColor: '#101014', webPreferences: { partition: 'persist:poeninja', sandbox: true, contextIsolation: true, nodeIntegration: false } });
    ninjaWin.setAlwaysOnTop(true, 'screen-saver');
    ninjaWin.webContents.setUserAgent(app.userAgentFallback.replace(/ Electron\/\S+/, '').replace(/ (?:p4wny-poe2-companion|P4wny PoE2 Companion)\/\S+/gi, ''));
    ninjaWin.webContents.session.setPermissionRequestHandler((_wc, _p, cb) => cb(false));
    const pinItem = { label: '📌 Keep on top', type: 'checkbox', checked: true, click: (m) => ninjaWin.setAlwaysOnTop(m.checked, m.checked ? 'screen-saver' : undefined) };
    ninjaWin.setMenu(Menu.buildFromTemplate([
      { label: '← Back', click: () => ninjaWin.webContents.navigationHistory.canGoBack() && ninjaWin.webContents.navigationHistory.goBack() },
      { label: '⟳ Reload', click: () => ninjaWin.webContents.reload() },
      { label: '🔗 Linked gems', click: go }, pinItem,
      { label: '↗ Open in browser', click: () => shell.openExternal(ninjaWin.webContents.getURL()) }
    ]));
    ninjaWin.webContents.setWindowOpenHandler(({ url: u }) => { shell.openExternal(u); return { action: 'deny' }; });
    let saveT = null;
    const remember = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (ninjaWin && !ninjaWin.isDestroyed()) { getSettings().ninjaBounds = ninjaWin.getBounds(); saveSettings(); } }, 400); };
    ninjaWin.on('moved', remember); ninjaWin.on('resized', remember);
    ninjaWin.on('closed', () => { ninjaWin = null; });
    ninjaWin.webContents.once('did-finish-load', go);
    ninjaWin.loadURL(url); watchCf();
  }

  // ── 4. the hotkey ──────────────────────────────────────────────────────────
  let busy = false;
  async function trigger() {
    if (busy) return; busy = true;
    try {
      const text = await readClip();
      if (!text) { toast('Copy an English item description in PoE2 first, then check its price.'); return; }
      const gem = gemName(text);
      if (gem && getSettings().gemDirect !== false) { log('gem → poe.ninja', gem); openNinjaBuilds(gem); return; }
      showPopup(text);
    } catch (e) { log('trigger failed', String(e && e.stack || e)); toast('Price check failed. See pricecheck.log in Application Support/PoE2 Companion Mac.'); }
    finally { busy = false; }
  }

  ipcMain.handle('price:pending', ({ sender }) => {
    if (sender !== pcWin?.webContents) return null;
    subscribed = true;
    return pending;
  });
  ipcMain.handle('price:search', (_e, q, league) => search(q, league));
  ipcMain.handle('price:data', (_e, name) => tradeData(name));
  ipcMain.handle('price:league', () => tradeLeague());
  ipcMain.handle('price:site', (_e, url) => openSite(String(url)));
  ipcMain.handle('price:ninjaBuilds', (_e, skill) => { dismiss(); openNinjaBuilds(skill); });
  const preview = () => showPopup('', true);
  ipcMain.handle('price:preview', preview);
  ipcMain.handle('price:hide', dismiss);
  ipcMain.handle('price:text', (_e, text) => { if (itemText(text)) { showPopup(String(text)); return true; } return false; });
  ipcMain.handle('price:clip', async () => {
    const t = await readClip();
    if (t) { const g = gemName(t); if (g && getSettings().gemDirect !== false) openNinjaBuilds(g); else showPopup(t); return { ok: true }; }
    return { ok: false };
  });
  return { trigger, showPopup, preview, passThrough, dismiss, setGameCursor: on => panel?.setGameCursor(on), isOpen: () => !!pending };
};

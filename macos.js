'use strict';
const fs = require('node:fs');
const path = require('node:path');
const repo = 'FrostLight-Selengrad/p4wny-poe2-companion';

function candidateLogPaths(home, shared = '/Users/Shared') {
  const support = path.join(home, 'Library', 'Application Support');
  const steam = path.join(support, 'Steam');
  const libraries = new Set([path.join(shared, 'SteamLibrary'), steam]);
  for (const dir of ['steamapps', 'config']) {
    try {
      const vdf = fs.readFileSync(path.join(steam, dir, 'libraryfolders.vdf'), 'utf8');
      for (const [, location] of vdf.matchAll(/"path"\s+"(\/[^"]+)"/g)) libraries.add(location);
    } catch { /* The standalone client can run without Steam. */ }
  }
  const roots = [...libraries].map(base => path.join(base, 'steamapps', 'common', 'Path of Exile 2'));
  roots.push(path.join(support, 'Path of Exile 2'));
  return roots.flatMap(base => [
    path.join(base, 'Cache', 'Logs', 'Client.txt'),
    path.join(base, 'logs', 'Client.txt')
  ]);
}

function findLogs(candidates) {
  const logs = [];
  for (const p of candidates) {
    try {
      fs.accessSync(p, fs.constants.R_OK);
      const st = fs.statSync(p);
      if (st.isFile()) logs.push({ p, t: st.mtimeMs });
    } catch { /* Ignore missing installs and inaccessible volumes. */ }
  }
  return logs.sort((a, b) => b.t - a.t);
}

function itemText(value) {
  if (typeof value !== 'string' || value.length > 65536) return null;
  const text = value.trim();
  return /^(Item Class|Rarity): [^\n]+/.test(text) && /^--------/m.test(text) ? text : null;
}

function macRelease(releases) {
  for (const r of releases) {
    if (r.draft || !/^v\d+\.\d+\.\d+(-beta\.\d+)?$/.test(r.tag_name)) continue;
    const asset = r.assets?.find(a => a.name === 'PoE2-Companion-' + r.tag_name + '-macos-arm64.zip');
    if (asset && asset.browser_download_url?.startsWith('https://github.com/' + repo + '/releases/download/')) return { r, asset };
  }
  return null;
}

function versionParts(v) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+))?$/.exec(v);
  return match ? [+match[1], +match[2], +match[3], match[4] ? +match[4] : Infinity] : [0,0,0,0];
}
function newer(a, b) {
  const x = versionParts(a), y = versionParts(b);
  for (let i=0; i<x.length; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}
module.exports = { repo, candidateLogPaths, findLogs, itemText, macRelease, newer };

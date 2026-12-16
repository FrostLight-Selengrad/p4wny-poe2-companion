'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const mac = require('../macos');
const { parse } = require('../renderer/itemparse');
const pkg = require('../package.json');

test('Steam libraries with spaces, shared and standalone clients, latest readable log', t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'companion-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const home = path.join(temp, 'home');
  const shared = path.join(temp, 'Shared');
  const custom = path.join(temp, 'External SSD');
  const support = path.join(home, 'Library/Application Support');
  function write(p, data) {
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, data);
    return p;
  }
  write(path.join(support, 'Steam/steamapps/libraryfolders.vdf'), '"path"  "' + custom + '"');
  const end = 'steamapps/common/Path of Exile 2/Cache/Logs/Client.txt';
  const first = write(path.join(shared, 'SteamLibrary', end), '');
  const second = write(path.join(custom, end), '');
  fs.utimesSync(first, 1, 1);
  const candidates = mac.candidateLogPaths(home, shared);
  assert.ok(candidates.includes(path.join(support, 'Steam', end)));
  assert.ok(candidates.includes(path.join(support, 'Path of Exile 2/Cache/Logs/Client.txt')));
  assert.deepEqual(mac.findLogs(candidates).map(x => x.p), [second, first]);
});

test('missing files and directories do not count as logs', () => {
  assert.deepEqual(mac.findLogs([__dirname, path.join(__dirname, 'missing.txt')]), []);
});

test('only explicit English item descriptions reach the price parser', () => {
  for (const value of [undefined, '', 'not game data', 'Rarity: Rare', 'x'.repeat(65537)]) {
    assert.equal(mac.itemText(value), null);
  }
  const item = 'Item Class: Rings\r\nRarity: Rare\r\nTrial\r\nIron Ring\r\n--------\r\nItem Level: 14';
  const r = parse(mac.itemText(item));
  assert.equal(r.category, 'accessory.ring');
  assert.equal(r.ilvl, 14);
});

test('beta versions compare numerically, stable takes precedence', () => {
  assert.ok(mac.newer('v1.2.3-beta.10', '1.2.3-beta.2'));
  assert.ok(mac.newer('1.2.3', '1.2.3-beta.10'));
  assert.ok(!mac.newer('1.2.3-beta.2', '1.2.3'));
  assert.ok(!mac.newer(pkg.version, pkg.version));
});

test('only the fork’s public arm64 archives are offered as updates', () => {
  const tag = 'v' + pkg.version;
  const name = 'PoE2-Companion-' + tag + '-macos-arm64.zip';
  const url = 'https://github.com/' + mac.repo + '/releases/download/' + tag + '/' + name;
  const item = { tag_name: tag, assets: [{ name, browser_download_url: url }] };
  assert.equal(mac.macRelease([{...item, draft:true}, {...item, assets:[{name:'win64.zip'}]}]), null);
  assert.equal(mac.macRelease([{ ...item, assets: [{ name, browser_download_url: 'https://example.org/' }] }]), null);
  assert.equal(mac.macRelease([item]).asset.browser_download_url, url);
  assert.equal(pkg.repository, 'github:' + mac.repo);
});

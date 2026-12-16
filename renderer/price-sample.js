// Fixed local fixtures. Never mix these prices with an actual copied item.
function priceSample() {
  const league = 'Offline preview';
  const text = [
    'Item Class: Amulets', 'Rarity: Magic', "Viscountess' Stellar Amulet of Disaster",
    '--------', 'Item Level: 38', '--------', '+6 to all Attributes',
    '+38 to Spirit', '24% increased Critical Hit Chance'
  ].join('\n');
  const mods = ['+# to all Attributes', '+# to Spirit', '#% increased Critical Hit Chance'];
  const stats = { result: [{ id: 'explicit', entries: mods.map((text, i) => ({ text, id: 'explicit.sample_' + i })) }] };
  const names = ['Sorrow Locket', 'Eagle Noose', 'Agony Rosary', 'Tempest Noose',
    'Corruption Idol', 'Gale Beads', 'Soul Rosary', 'Foe Collar', 'Plague Scalpel', 'Bramble Collar of the Stars'];
  const listings = Array.from({ length: 16 }, (_, i) => ({
    name: names[i % names.length], online: i % 3 !== 2, ilvl: 44 + 2 * i,
    price: { amount: [1, 1, 1, 5, 5, 7][i] || 10, currency: 'ex' },
    indexed: new Date(Date.now() - (i ? i * 86400000 : 59 * 60000)).toISOString()
  }));
  return { text, stats, league, result: { ok: true, league, total: listings.length, listings } };
}
if (typeof module !== 'undefined') module.exports = priceSample;

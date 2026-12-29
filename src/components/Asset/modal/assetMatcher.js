const STOP_WORDS = new Set([
  'dan',
  'atau',
  'yang',
  'di',
  'ke',
  'dari',
  'untuk',
  'ada',
  'nya',
  'pcs',
  'unit',
  'buah',
  'set',
  'rak',
  'box',
]);

const tokenize = (text = '') =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

/**
 * Mencari kecocokan aset Layer 2/3 secara lokal (0 token AI):
 * - 'exact': nama barang atau part_number sama persis
 * - 'similar': kemiripan kata kunci >= 2 kata & rasio >= 0.45
 */
export const findSimilarAssetMatch = (item = {}, existingAssets = []) => {
  if (Number(item.kategori_layer) === 1 || !existingAssets.length) return null;

  const targetName = (item.nama_barang || '').trim().toLowerCase();
  const targetPart = (item.spesifikasi?.part_number || '').trim().toLowerCase();
  const targetTokens = new Set([
    ...tokenize(item.nama_barang),
    ...tokenize(Object.values(item.spesifikasi || {}).join(' ')),
  ]);

  let bestSimilar = null;

  for (const asset of existingAssets) {
    if (Number(asset.kategori_layer) === 1) continue;
    if (item.id && asset.id === item.id) continue;

    const aName = (asset.nama_barang || '').trim().toLowerCase();
    const aPart = (asset.spesifikasi?.part_number || '').trim().toLowerCase();

    if ((targetPart && aPart && targetPart === aPart) || (targetName && aName === targetName)) {
      return { asset, matchType: 'exact', score: 1 };
    }

    if (targetTokens.size === 0) continue;
    const assetTokens = tokenize(
      `${asset.nama_barang || ''} ${Object.values(asset.spesifikasi || {}).join(' ')}`
    );
    if (assetTokens.length === 0) continue;

    let overlap = 0;
    assetTokens.forEach((tok) => {
      if (targetTokens.has(tok)) overlap += 1;
    });

    const minLen = Math.min(targetTokens.size, assetTokens.length);
    const ratio = minLen > 0 ? overlap / minLen : 0;

    if (overlap >= 2 && ratio >= 0.45) {
      if (!bestSimilar || ratio > bestSimilar.score) {
        bestSimilar = { asset, matchType: 'similar', score: ratio };
      }
    }
  }

  return bestSimilar;
};

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  HERO_IMAGE,
  LEGACY_REPLACED_PRODUCT_IDS,
  NIBBLES_PRODUCTS,
  PICKLE_IMAGES,
  type Product,
} from './products';
import { mergeCatalogProducts } from '../lib/catalogMerge';

describe('Nibbles Pickles 22-Item Customer Catalog', () => {
  it('contains all 22 price list items across all 4 categories', () => {
    assert.equal(NIBBLES_PRODUCTS.length, 22);

    const byCategory = new Map<string, number>();
    for (const p of NIBBLES_PRODUCTS) {
      byCategory.set(p.category, (byCategory.get(p.category) ?? 0) + 1);
    }

    assert.equal(byCategory.get('premium-400g'), 8);
    assert.equal(byCategory.get('premium-900g'), 8);
    assert.equal(byCategory.get('bogo-combos'), 2);
    assert.equal(byCategory.get('chaska-bulk'), 4);
  });

  it('matches official Pachranga Agro Foods MRPs, carton prices, and 5% GST on key SKUs', () => {
    const bySno = new Map(NIBBLES_PRODUCTS.map((p) => [p.sno, p]));

    const mixed400 = bySno.get('1');
    assert.ok(mixed400);
    assert.equal(mixed400.originalPrice, 110);
    assert.equal(mixed400.retailPerCtn, 1680);
    assert.equal(mixed400.gstRate, 5);

    const sweetLime400 = bySno.get('6');
    assert.ok(sweetLime400);
    assert.equal(sweetLime400.originalPrice, 130);
    assert.equal(sweetLime400.retailPerCtn, 2160);
    assert.equal(sweetLime400.hasFlavorVariants, true);
    assert.ok(sweetLime400.packOptions.length >= 6); // 5 flavors + full carton

    const dela400 = bySno.get('7');
    assert.ok(dela400);
    assert.equal(dela400.originalPrice, 190);
    assert.equal(dela400.retailPerCtn, 2880);
    assert.equal(dela400.hasFlavorVariants, true);

    const chutney500 = bySno.get('8');
    assert.ok(chutney500);
    assert.equal(chutney500.packSize, '500g');
    assert.equal(chutney500.originalPrice, 190);

    const bogo400 = bySno.get('8 (BOGO)');
    assert.ok(bogo400);
    assert.equal(bogo400.originalPrice, 160);
    assert.equal(bogo400.retailPerCtn, 3000);
    assert.equal(bogo400.customVisual, 'bogo-twin');

    const bogo900 = bySno.get('14 (BOGO)');
    assert.ok(bogo900);
    assert.equal(bogo900.originalPrice, 320);
    assert.equal(bogo900.retailPerCtn, 2520);
    assert.equal(bogo900.customVisual, 'bogo-twin');

    const mixedChaska = bySno.get('17');
    assert.ok(mixedChaska);
    assert.equal(mixedChaska.packSize, '4.5 kg');
    assert.equal(mixedChaska.originalPrice, 350);
    assert.equal(mixedChaska.retailPerCtn, 900);

    const mangoChaska = bySno.get('18');
    assert.ok(mangoChaska);
    assert.equal(mangoChaska.originalPrice, 375);
    assert.equal(mangoChaska.retailPerCtn, 1000);

    const greenChilliChaska = bySno.get('19');
    assert.ok(greenChilliChaska);
    assert.equal(greenChilliChaska.originalPrice, 400);
    assert.equal(greenChilliChaska.retailPerCtn, 1080);

    const mixedRozana = bySno.get('20');
    assert.ok(mixedRozana);
    assert.equal(mixedRozana.originalPrice, 320);
    assert.equal(mixedRozana.retailPerCtn, 800);
  });

  it('assigns valid existing studio photo assets to hero and every single product', () => {
    const repoRoot = process.cwd();
    assert.ok(fs.existsSync(path.join(repoRoot, HERO_IMAGE.replace(/^\//, ''))));

    for (const imgPath of Object.values(PICKLE_IMAGES)) {
      assert.ok(fs.existsSync(path.join(repoRoot, imgPath)), `Missing image asset: ${imgPath}`);
    }

    for (const product of NIBBLES_PRODUCTS) {
      assert.ok(product.image, `Product ${product.id} missing image`);
      const relative = product.image.replace(/^\//, '');
      assert.ok(
        fs.existsSync(path.join(repoRoot, relative)),
        `Product ${product.id} image missing on disk: ${relative}`
      );
      assert.ok(product.packOptions.length >= 2, `Product ${product.id} should offer pack options`);
    }
  });

  it('filters out legacy replaced protein bar overrides in mergeCatalogProducts', () => {
    const legacyId = Array.from(LEGACY_REPLACED_PRODUCT_IDS)[0];
    assert.ok(legacyId);

    const fakeLegacyDoc: Product = {
      ...NIBBLES_PRODUCTS[0],
      id: legacyId,
      name: 'Old Protein Bar',
      shortName: 'Old Bar',
    };

    const customPickle: Product = {
      ...NIBBLES_PRODUCTS[0],
      id: 'nibbles-jackfruit-400g',
      name: 'Jackfruit Pickle (400g)',
      shortName: 'Jackfruit 400g',
    };

    const merged = mergeCatalogProducts(NIBBLES_PRODUCTS, [fakeLegacyDoc, customPickle]);
    assert.equal(merged.length, 23);
    assert.equal(
      merged.some((p) => p.id === legacyId),
      false,
      'Legacy protein bar override must be stripped'
    );
    assert.equal(
      merged.some((p) => p.id === 'nibbles-jackfruit-400g'),
      true,
      'Valid custom pickle item should be preserved'
    );
  });
});

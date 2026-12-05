const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

const heroSlide = read('snippets/bf-hero-slide.liquid');
const heroSection = read('sections/bf-hero-countdown.liquid');
const heroStyles = read('assets/bf-home.css');
const theme = read('assets/theme.js');
const productBlock = read('sections/product-block.liquid');
const productTab = read('sections/product-tab-block.liquid');

test('el hero usa la alineación global que se configura en la sección', () => {
  assert.match(heroSlide, /sec\.btn_align == 'left'/);
  assert.match(heroSlide, /sec\.btn_align_desktop == 'left'/);

  const blockSchema = heroSection.slice(heroSection.indexOf('"blocks"'), heroSection.indexOf('"presets"'));
  assert.doesNotMatch(blockSchema, /"id": "btn_align(?:_desktop)?"/);
});

test('los márgenes globales del botón no anulan la alineación del CTA', () => {
  assert.match(heroStyles, /\.bf-herocar__content \.bf-hero__cta\s*\{[^}]*margin-left:\s*0[^}]*margin-right:\s*0[^}]*\}/);
});

test('los carruseles publican la cantidad móvil para el inicializador', () => {
  assert.match(productBlock, /data-item-to-show-mobile="\{\{ section\.settings\.per_row_mobile \}\}"/);
  assert.match(productTab, /data-item-to-show-mobile="\{\{ section\.settings\.per_row_mobile \}\}"/);
});

test('Slick conserva la cantidad móvil configurada al inicializar y refrescar', () => {
  const start = theme.indexOf('productBlockSilder: function(wrapper)');
  const end = theme.indexOf('productBlockInfiniteScroll: function()', start);
  const initializer = theme.slice(start, end);

  assert.match(initializer, /data-item-to-show-mobile/);
  assert.match(initializer, /slidesToShow:\s*itemToShowMobile/);
  assert.doesNotMatch(initializer, /slidesToShow:\s*1,/);
});

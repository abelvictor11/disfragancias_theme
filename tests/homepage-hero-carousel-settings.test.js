const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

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

function slickOptions(mobile, desktop) {
  const start = theme.indexOf('productBlockSilder: function(wrapper)');
  const end = theme.indexOf('productBlockInfiniteScroll: function()', start);
  const initializer = theme.slice(start, end);
  let options;
  const grid = {
    length: 1,
    attr: (name) => name === 'data-item-to-show-mobile' ? mobile : undefined,
    data: (name) => name === 'item-to-show' ? desktop : undefined,
    find: () => [],
    hasClass: () => false,
    not: () => true,
    parents: () => [],
    slick: (config) => { options = config; }
  };
  const context = {
    window: { arrows: {} },
    document: { body: { classList: { contains: () => false } } },
    $: () => ({ hasClass: () => false })
  };
  const halo = vm.runInNewContext('({' + initializer + '})', context);
  halo.productBlockSilder({ find: () => grid });
  return options;
}

function settingsAt(options, width) {
  const active = options.responsive.filter(({ breakpoint }) => width > breakpoint)
    .sort((a, b) => b.breakpoint - a.breakpoint)[0];
  return active && active.settings || options;
}

test('Slick conserva 1.5 al aplicar el breakpoint de teléfonos y mantiene escritorio', () => {
  const options = slickOptions('1.5', 2.5);
  for (const width of [320, 321, 375, 390, 767]) {
    const settings = settingsAt(options, width);
    assert.equal(settings.slidesToShow, 1.5, width + 'px');
    assert.equal(settings.slidesToScroll, 1);
  }
  assert.equal(settingsAt(options, 1440).slidesToShow, 2.5);
});

test('Slick conserva el comportamiento anterior sin un valor móvil explícito', () => {
  const options = slickOptions(undefined, 2.5);
  assert.equal(settingsAt(options, 320).slidesToShow, 1);
  assert.equal(settingsAt(options, 390).slidesToShow, 1);
  assert.equal(settingsAt(slickOptions(undefined, 4), 390).slidesToScroll, 2);
});

function heroTimers({ hasCountdown = true, reduced = false, expired = false } = {}) {
  const timers = new Set();
  const events = new Map();
  const root = {
    getAttribute: (key) => key === 'data-autoplay' ? '6' : expired ? '2000-01-01' : '2099-01-01',
    querySelector: (key) => key === '[data-bf-track]' ? track : hasCountdown ? {} : null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  };
  const track = { children: [{}, {}], addEventListener: () => {} };
  let timerId = 0;
  const script = heroSection.match(/<script>([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(script, {
    window: { Shopify: { designMode: true }, matchMedia: () => ({ matches: reduced }) },
    document: {
      getElementById: () => root,
      addEventListener: (type, listener) => events.set(type, listener),
      removeEventListener: (type) => events.delete(type)
    },
    setInterval: () => { timers.add(++timerId); return timerId; },
    clearInterval: (id) => timers.delete(id)
  });
  return { timers, events, root };
}

test('el hero libera temporizadores al retirar su sección del editor', () => {
  const { timers, events, root } = heroTimers();
  assert.equal(timers.size, 2);
  events.get('shopify:section:unload')({ target: { contains: () => false } });
  assert.equal(timers.size, 2);
  events.get('shopify:section:unload')({ target: { contains: (node) => node === root } });
  assert.equal(timers.size, 0);
  assert.equal(events.size, 0);
});

test('el hero no programa un contador invisible o vencido ni autoplay con movimiento reducido', () => {
  assert.equal(heroTimers({ hasCountdown: false, reduced: true }).timers.size, 0);
  assert.equal(heroTimers({ expired: true, reduced: true }).timers.size, 0);
});

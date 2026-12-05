const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');

for (const view of ['grid', 'list']) {
    test(`USF ${view}: calcula opciones con el producto disponible en la vista Shopify`, () => {
        const source = fs.readFileSync(path.join(root, `templates/product.usf-${view}-form.liquid`), 'utf8');
        assert.match(source, /for option in product\.options_with_values/);
        assert.doesNotMatch(source, /product_card_product/);
        const loop = source.indexOf('for option in product.options_with_values');
        assert.match(source.slice(0, loop), /assign position = 0/,
            'Una posición ausente hace que el popup trate Size como la segunda opción');
    });
}

const theme = fs.readFileSync(path.join(root, 'assets/theme.js'), 'utf8');
const start = theme.indexOf('resolveQuickShopVariant: function(');
const end = theme.indexOf('changeSwatchQuickShop: function', start);
assert.ok(start >= 0 && end > start, 'El tema debe exponer el resolvedor de compra rápida');
const halo = vm.runInNewContext('({' + theme.slice(start, end) + '})', { $: (input) => input });

function radio(index, value) {
    return { length: 1, attr: () => index, val: () => value };
}

test('la selección de Size cambia el decant por 100 ML en el formulario activo', () => {
    const form = {
        length: 1,
        find: () => ({ each: (visit) => visit.call(radio('option1', '5 ML (Decant)')) })
    };
    const product = {
        options: ['Size'],
        variants: [{ id: 11, options: ['5 ML (Decant)'] }, { id: 22, options: ['100 ML'] }]
    };
    assert.equal(halo.resolveQuickShopVariant(form, product, radio('option1', '100 ML')).id, 22);
    assert.equal(halo.resolveQuickShopVariant(form, product, radio('option1', '75 ML')), null);
    const formWithoutSelection = { length: 1, find: () => ({ each: () => {} }) };
    assert.equal(halo.resolveQuickShopVariant(formWithoutSelection, product, radio('option2', '100 ML')), null);
});

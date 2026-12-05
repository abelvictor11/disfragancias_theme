const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '..', 'assets/card-variant-media.js'), 'utf8');
const start = script.indexOf('    function scheduleApply(');
const end = script.indexOf('    document.addEventListener', start);

test('la última selección controla imagen, enlace y precio aun si un callback anterior ya estaba en cola', () => {
    const card = { isConnected: true };
    const otherCard = { isConnected: true };
    const variants = [{ id: 5 }, { id: 100 }];
    const frames = [], retries = [], updates = [];
    const context = {
        pendingSelection: new WeakMap(),
        closest: (label) => label.card,
        variantIdFromLabel: (label) => String(label.id),
        productData: () => ({ variants }),
        imageUrl: (variant) => variant.id,
        updateMainImage: (target, id) => updates.push([target, 'image', id]),
        updateProductLinks: (target, id) => updates.push([target, 'link', Number(id)]),
        renderPrimaryPrice: (target, variant) => updates.push([target, 'price', variant.id]),
        window: {
            requestAnimationFrame: (fn) => frames.push(fn),
            setTimeout: (fn) => retries.push(fn),
            cancelAnimationFrame: () => {},
            clearTimeout: () => {}
        }
    };
    vm.runInNewContext(script.slice(start, end), context);
    context.scheduleApply({ id: 5, card, isConnected: true });
    context.scheduleApply({ id: 100, card, isConnected: true });
    context.scheduleApply({ id: 5, card: otherCard, isConnected: true });
    frames.forEach((fn) => fn());
    retries[0]();
    otherCard.isConnected = false;
    retries.slice(1).forEach((fn) => fn());
    assert.deepEqual(updates.filter(([target]) => target === card).map(([, ...update]) => update),
        [['image', 100], ['link', 100], ['price', 100], ['image', 100], ['link', 100], ['price', 100]]);
    assert.equal(updates.filter(([target]) => target === otherCard).length, 3);
});

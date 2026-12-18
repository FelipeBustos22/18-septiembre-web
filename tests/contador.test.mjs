import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const component = readFileSync(new URL('../src/components/Contador.astro', import.meta.url), 'utf8');
const script = component.match(/<script>([\s\S]*?)<\/script>/)[1];

function startClock(initialDate) {
  let now = new Date(initialDate).getTime();
  let tick;
  const elements = Object.fromEntries(['dias', 'horas', 'minutos', 'segundos', 'barra-sed', 'porcentaje-sed', 'celebracion']
    .map(id => [id, { innerText: '', style: {}, hidden: true }]));
  const body = { innerHTML: '' };
  class MockDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  runInNewContext(script, {
    Date: MockDate,
    document: { body, getElementById: id => elements[id] },
    setInterval: callback => { tick = callback; return 1; },
    clearInterval: () => { tick = undefined; },
  });
  return { elements, body, advance(date) { now = new Date(date).getTime(); tick?.(); } };
}

test('counts down before September 18', () => {
  const clock = startClock('2026-09-17T23:59:59');
  assert.equal(clock.elements.dias.innerText, '00');
  assert.equal(clock.elements.segundos.innerText, '01');
  assert.equal(clock.body.innerHTML, '');
});

test('celebrates September 18 and resets on September 19 without reloading', () => {
  const clock = startClock('2026-09-17T23:59:59');
  clock.advance('2026-09-18T00:00:00');
  assert.equal(clock.elements.celebracion.hidden, false);
  clock.advance('2026-09-19T00:00:00');
  assert.equal(clock.elements.celebracion.hidden, true);
  assert.equal(clock.elements.dias.innerText, '364');
  assert.equal(clock.elements['porcentaje-sed'].innerText, '18');
});

test('after September 18 counts down to next year on initial load', () => {
  const clock = startClock('2026-12-18T00:00:00');
  assert.equal(clock.body.innerHTML, '');
  assert.equal(clock.elements.dias.innerText, '274');
  assert.notEqual(clock.elements['porcentaje-sed'].innerText, '100');
});

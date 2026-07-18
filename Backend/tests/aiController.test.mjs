import test from 'node:test';
import assert from 'node:assert/strict';
import { computePriority, extractCartAction, inferRequestedCategory } from '../controllers/aiController.js';

test('place order requests stay as place_order actions', () => {
  const action = extractCartAction('please place order for the items in my cart');
  assert.equal(action.type, 'place_order');
  assert.equal(action.qty, 1);
});

test('remove requests preserve the requested quantity', () => {
  const action = extractCartAction('remove 2 headphones from cart');
  assert.equal(action.type, 'remove_from_cart');
  assert.equal(action.qty, 2);
  assert.equal(action.query, 'headphones');
});

test('suggestion category detection targets the requested category', () => {
  const category = inferRequestedCategory('suggest me some headphones', ['Electronics', 'Headphones', 'Shoes']);
  assert.equal(category, 'Headphones');
});

test('priority scales with urgency and stays capped at 100', () => {
  assert.equal(computePriority('low', 0), 20);
  assert.equal(computePriority('medium', 0), 60);
  assert.equal(computePriority('high', 0), 100);
  assert.equal(computePriority('medium', 100000000), 100);
});

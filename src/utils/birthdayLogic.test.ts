import test from 'node:test';
import assert from 'node:assert/strict';
import { isBirthdayDate } from './birthdayLogic';

test('isBirthdayDate returns true only on September 25 in local calendar time', () => {
  assert.equal(isBirthdayDate(new Date(2026, 8, 25, 0, 0, 0)), true);
  assert.equal(isBirthdayDate(new Date(2026, 8, 25, 23, 59, 59)), true);
  assert.equal(isBirthdayDate(new Date(2005, 8, 25, 12, 30, 0)), true);
});

test('isBirthdayDate returns false on neighboring days, other months, and invalid dates', () => {
  assert.equal(isBirthdayDate(new Date(2026, 8, 24, 23, 59, 59)), false);
  assert.equal(isBirthdayDate(new Date(2026, 8, 26, 0, 0, 0)), false);
  assert.equal(isBirthdayDate(new Date(2026, 7, 25, 12, 0, 0)), false);
  assert.equal(isBirthdayDate(new Date(2026, 9, 25, 12, 0, 0)), false);
  assert.equal(isBirthdayDate(new Date(2026, 10, 26, 21, 22, 0)), false);
  assert.equal(isBirthdayDate(new Date('invalid-date')), false);
});

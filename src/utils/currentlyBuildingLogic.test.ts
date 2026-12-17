import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENTLY_BUILDING_ITEMS,
  getCurrentlyBuildingText,
  getNextCurrentlyBuildingIndex,
} from './currentlyBuildingLogic';

test('CURRENTLY_BUILDING_ITEMS exposes the exact four rotating engineering phrases', () => {
  assert.deepEqual([...CURRENTLY_BUILDING_ITEMS], [
    'Currently building ClinicQueue',
    'Developing LifeGrid',
    'Exploring AI & Cloud',
    'Learning Python',
  ]);
});

test('getNextCurrentlyBuildingIndex cycles cleanly through all items', () => {
  assert.equal(getNextCurrentlyBuildingIndex(0, 4), 1);
  assert.equal(getNextCurrentlyBuildingIndex(1, 4), 2);
  assert.equal(getNextCurrentlyBuildingIndex(2, 4), 3);
  assert.equal(getNextCurrentlyBuildingIndex(3, 4), 0);
  assert.equal(getNextCurrentlyBuildingIndex(0, 0), 0);
});

test('getCurrentlyBuildingText returns valid wrapped text for any index', () => {
  assert.equal(getCurrentlyBuildingText(0), 'Currently building ClinicQueue');
  assert.equal(getCurrentlyBuildingText(1), 'Developing LifeGrid');
  assert.equal(getCurrentlyBuildingText(4), 'Currently building ClinicQueue');
  assert.equal(getCurrentlyBuildingText(-1), 'Learning Python');
});

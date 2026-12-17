import test from 'node:test';
import assert from 'node:assert/strict';
import { MOODBOARD_PINS, PORTFOLIO_PROJECTS } from '../data/portfolioData.ts';
import {
  filterMoodboardPins,
  formatSavedBoardExport,
  getMoodboardGroup,
  shufflePinsDeterministically,
  toggleSavedPinId,
} from './pinterestBoardLogic.ts';

test('getMoodboardGroup classifies visual diary tags cleanly into editorial board groups', () => {
  assert.equal(getMoodboardGroup('Candid'), 'Photography');
  assert.equal(getMoodboardGroup('Workspace Doodle'), 'Workspace & Notes');
  assert.equal(getMoodboardGroup('Typography Mood'), 'Typography & Color');
  assert.equal(getMoodboardGroup('Visual Storytelling'), 'Visual Culture');
});

test('filterMoodboardPins filters by board group and saved pin ids accurately', () => {
  const all = filterMoodboardPins(MOODBOARD_PINS, 'All Pins');
  assert.equal(all.length, MOODBOARD_PINS.length);

  const photos = filterMoodboardPins(MOODBOARD_PINS, 'Photography');
  assert.ok(photos.length > 0);
  assert.ok(photos.every((p) => getMoodboardGroup(p.tag) === 'Photography'));

  const savedOnly = filterMoodboardPins(MOODBOARD_PINS, 'All Pins', ['mb-chai', 'mb-peace'], true);
  assert.deepEqual(
    savedOnly.map((p) => p.id),
    ['mb-peace', 'mb-chai'],
  );
});

test('toggleSavedPinId adds new pin ids to the front and removes existing ones', () => {
  const added = toggleSavedPinId(['a'], 'b');
  assert.deepEqual(added, ['b', 'a']);

  const removed = toggleSavedPinId(added, 'a');
  assert.deepEqual(removed, ['b']);
});

test('shufflePinsDeterministically preserves all pins while reordering when seed > 0', () => {
  const base = shufflePinsDeterministically(MOODBOARD_PINS, 0);
  assert.deepEqual(base.map((p) => p.id), MOODBOARD_PINS.map((p) => p.id));

  const shuffled = shufflePinsDeterministically(MOODBOARD_PINS, 3);
  assert.equal(shuffled.length, MOODBOARD_PINS.length);
  assert.notDeepEqual(shuffled.map((p) => p.id), MOODBOARD_PINS.map((p) => p.id));
  assert.deepEqual(
    new Set(shuffled.map((p) => p.id)),
    new Set(MOODBOARD_PINS.map((p) => p.id)),
  );
});

test('formatSavedBoardExport outputs clean summary lines for saved works and mood pins', () => {
  const text = formatSavedBoardExport(
    [PORTFOLIO_PROJECTS[0]],
    [MOODBOARD_PINS[0]],
    'Warm social campaign references',
  );
  assert.match(text, /Board Note: Warm social campaign references/);
  assert.match(text, /Selected Portfolio Boards \(1\):/);
  assert.match(text, /ClinicQueue/);
  assert.match(text, /Visual Diary Pins \(1\):/);
  assert.match(text, /Peace & Productivity/);
});

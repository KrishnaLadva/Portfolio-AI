import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GITHUB_SOCIAL_LINK,
  INSTAGRAM_SOCIAL_LINK,
  LINKEDIN_SOCIAL_LINK,
  SOCIAL_LINKS,
  extractLinkedInHandle,
  normalizeSocialUrl,
  resolveSocialLinks,
} from './socialLinks';

test('SOCIAL_LINKS defines exact Instagram, LinkedIn, and GitHub profiles without fake stats', () => {
  assert.equal(SOCIAL_LINKS.length, 3);

  assert.equal(INSTAGRAM_SOCIAL_LINK.id, 'instagram');
  assert.equal(INSTAGRAM_SOCIAL_LINK.handle, '@ladva_2509');
  assert.equal(INSTAGRAM_SOCIAL_LINK.url, 'https://www.instagram.com/ladva_2509/');
  assert.equal(INSTAGRAM_SOCIAL_LINK.ctaLabel, 'Follow Me');

  assert.equal(LINKEDIN_SOCIAL_LINK.id, 'linkedin');
  assert.equal(LINKEDIN_SOCIAL_LINK.displayName, 'Krishna Ladva');
  assert.equal(LINKEDIN_SOCIAL_LINK.handle, 'krishnaladva09');
  assert.equal(LINKEDIN_SOCIAL_LINK.url, 'https://www.linkedin.com/in/krishnaladva09/');
  assert.equal(LINKEDIN_SOCIAL_LINK.ctaLabel, "Let's Connect");

  assert.equal(GITHUB_SOCIAL_LINK.id, 'github');
  assert.equal(GITHUB_SOCIAL_LINK.handle, 'KrishnaLadva');
  assert.equal(GITHUB_SOCIAL_LINK.url, 'https://github.com/KrishnaLadva');
  assert.equal(GITHUB_SOCIAL_LINK.ctaLabel, 'Explore Code');

  for (const item of SOCIAL_LINKS) {
    assert.ok(item.ariaLabel.includes('opens in a new tab'));
    assert.equal(item.tooltipLabel, item.platformName);
    assert.doesNotMatch(item.ariaLabel, /@ladva_2509|krishnaladva09|KrishnaLadva|https?:\/\//i);
    assert.doesNotMatch(item.description, /\d+k\b|\bfollowers\b|\bconnections\b/i);
    assert.doesNotMatch(item.stickerNote, /\d+k\b|\bfollowers\b|\bconnections\b/i);
  }
});

test('resolveSocialLinks normalizes Krishna LinkedIn URL with canonical trailing slash', () => {
  const withoutTrailingSlash = resolveSocialLinks('https://www.linkedin.com/in/krishnaladva09');
  assert.equal(withoutTrailingSlash.linkedin.url, 'https://www.linkedin.com/in/krishnaladva09/');
  assert.equal(withoutTrailingSlash.linkedin.handle, 'krishnaladva09');
  assert.equal(withoutTrailingSlash.linkedin.tooltipLabel, 'LinkedIn');
  assert.equal(withoutTrailingSlash.instagram.url, 'https://www.instagram.com/ladva_2509/');
  assert.equal(withoutTrailingSlash.github.url, 'https://github.com/KrishnaLadva');
  assert.equal(withoutTrailingSlash.all.length, 3);
});

test('normalizeSocialUrl blocks unsafe javascript: URLs and invalid strings', () => {
  assert.equal(
    normalizeSocialUrl('javascript:alert(1)', LINKEDIN_SOCIAL_LINK.url),
    LINKEDIN_SOCIAL_LINK.url,
  );
  assert.equal(
    normalizeSocialUrl('not a valid url', LINKEDIN_SOCIAL_LINK.url),
    LINKEDIN_SOCIAL_LINK.url,
  );
  assert.equal(
    extractLinkedInHandle('https://www.linkedin.com/in/krishnaladva09/'),
    'krishnaladva09',
  );
});

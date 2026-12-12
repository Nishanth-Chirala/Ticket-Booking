import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMovieDocument } from '../utils/movieUtils.js';
import { isMovieReleased } from '../utils/movieStatusUtils.js';
import { getDateKeyInTimeZone, parseZonedDateTime } from '../utils/timezoneUtils.js';

test('buildMovieDocument maps form data into backend-compatible movie fields', () => {
  const payload = {
    title: 'The New Horizon',
    description: 'A crew explores the stars.',
    genres: 'Sci-Fi, Adventure',
    language: 'English',
    releaseDate: '2026-08-15',
    duration: '142',
    posterImage: 'https://example.com/poster.jpg',
    bannerImage: 'https://example.com/banner.jpg',
    trailerUrl: 'https://example.com/trailer.mp4',
    rating: '8.4',
    status: 'Now Playing',
    director: 'Ava Chen',
    castMembers: [
      { name: 'Kai', characterName: 'Jules', image: 'https://example.com/kai.jpg' },
    ],
  };

  const doc = buildMovieDocument(payload);

  assert.equal(doc.title, 'The New Horizon');
  assert.equal(doc.overview, 'A crew explores the stars.');
  assert.equal(doc.poster_path, 'https://example.com/poster.jpg');
  assert.equal(doc.backdrop_path, 'https://example.com/banner.jpg');
  assert.equal(doc.release_date, '2026-08-15');
  assert.equal(doc.original_language, 'English');
  assert.equal(doc.vote_average, 8.4);
  assert.equal(doc.runtime, 142);
  assert.equal(doc.status, 'Now Playing');
  assert.equal(doc.director, 'Ava Chen');
  assert.equal(doc.genres[0].name, 'Sci-Fi');
  assert.equal(doc.genres[1].name, 'Adventure');
  assert.equal(doc.casts[0].name, 'Kai');
  assert.equal(doc.casts[0].character_name, 'Jules');
  assert.equal(doc.casts[0].profile_path, 'https://example.com/kai.jpg');
});

test('isMovieReleased considers a movie released on its release date', () => {
  const now = new Date('2026-08-15T12:00:00.000Z');

  assert.equal(isMovieReleased('2026-08-15', now), true);
  assert.equal(isMovieReleased('2026-08-16', now), false);
  assert.equal(isMovieReleased('', now), false);
});

test('timezone helpers keep release dates and showtimes in Kolkata', () => {
  const showTime = parseZonedDateTime('2026-08-15T09:30');
  assert.equal(showTime.toISOString(), '2026-08-15T04:00:00.000Z');
  assert.equal(
    getDateKeyInTimeZone(new Date('2026-08-14T20:30:00.000Z')),
    '2026-08-15'
  );
});

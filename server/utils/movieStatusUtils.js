import Movie from '../models/Movie.js';
import Show from '../models/Show.js';
import { getDateKeyInTimeZone } from './timezoneUtils.js';

export const isMovieReleased = (releaseDate, now = new Date()) => {
  if (!releaseDate) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) return false;
  return releaseDate <= getDateKeyInTimeZone(now);
};

export const syncMovieStatuses = async (now = new Date()) => {
  const comingSoonMovies = await Movie.find({
    status: 'Coming Soon',
  }).select('_id release_date');

  const showMovieIds = await Show.distinct('movie', {
    showDateTime: { $gte: now },
  });
  const showMovieIdSet = new Set(showMovieIds.map((id) => id.toString()));

  const releasedIds = comingSoonMovies
    .filter(
      (movie) =>
        showMovieIdSet.has(movie._id.toString()) ||
        isMovieReleased(movie.release_date, now)
    )
    .map((movie) => movie._id);

  let updated = 0;
  if (releasedIds.length > 0) {
    const result = await Movie.updateMany(
      { _id: { $in: releasedIds }, status: 'Coming Soon' },
      { $set: { status: 'Now Playing' } }
    );
    updated = result.modifiedCount;
  }

  return { checked: comingSoonMovies.length, updated };
};

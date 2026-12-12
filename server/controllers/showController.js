import mongoose from 'mongoose';
import Theatre from '../models/Theatre.js';
import {
  active,
  visibleShows,
  buildSlots,
  check,
  conflict,
  failure,
} from '../utils/theatres.js';
import Movie from '../models/Movie.js';
import Show from '../models/Show.js';
import { syncMovieStatuses } from '../utils/movieStatusUtils.js';
import { getDateKeyInTimeZone } from '../utils/timezoneUtils.js';

export const getNowPlayingMovies = async (req, res) => {
  try {
    await syncMovieStatuses();
    const movies = await Movie.find({
      status: 'Now Playing',
    }).sort({ createdAt: -1 });
    res.json({ success: true, movies });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

export const addShow = async (req, res) => {
  try {
    const { theatreId, screen, movieId, showsInput, showPrice } = req.body;
    check(
      [theatreId, movieId].every(
        (id) => typeof id === 'string' && mongoose.isObjectIdOrHexString(id),
      ),
      'Select a movie and theatre',
    );
    check(Number.isInteger(screen) && screen > 0, 'Select a screen');
    check(Number.isFinite(showPrice) && showPrice > 0, 'Enter a positive ticket price');
    await mongoose.connection.transaction(async (session) => {
      // Concurrent scheduling and deactivation write the same venue, forcing a retry on conflict.
      const theatre = await Theatre.findOneAndUpdate(
        { _id: theatreId, createdBy: req.user._id, ...active, screenCount: { $gte: screen } },
        { $inc: { scheduleVersion: 1 } },
        { session, new: true },
      );
      check(theatre, 'Select an approved theatre and a valid screen');
      const movie = await Movie.findOne({ _id: movieId, status: 'Now Playing' }).session(
        session,
      );
      check(movie, 'Select a now-playing movie');
      const slots = buildSlots(showsInput, movie.runtime);
      const taken = await Show.exists({
        theatre: theatreId,
        screen,
        $or: slots.map(conflict),
      }).session(session);
      check(!taken, 'An existing show overlaps on this screen');
      const venue = [theatre.name, theatre.address, theatre.city, 'Screen ' + screen].join(
        ' · ',
      );
      await Show.insertMany(
        slots.map((slot) => ({
          ...slot,
          venue,
          theatre: theatreId,
          screen,
          createdBy: req.user._id,
          movie: movieId,
          showPrice,
        })),
        { session },
      );
    });
    res.json({ success: true, message: 'Shows scheduled' });
  } catch (error) {
    failure(res, error);
  }
};
export const getShows = async (req, res) => {
  try {
    await syncMovieStatuses();
    const shows = await Show.find(await visibleShows(req.query.city))
      .populate('movie')
      .sort({ showDateTime: 1 });

    const uniqueMovies = [];
    const seenMovieIds = new Set();

    shows.forEach((show) => {
      const movieId = show.movie?._id?.toString();
      if (!movieId || seenMovieIds.has(movieId)) {
        return;
      }

      seenMovieIds.add(movieId);
      uniqueMovies.push(show.movie);
    });

    res.json({ success: true, shows: uniqueMovies });
  } catch (error) {
    console.error(error);

    res.json({ success: false, message: error.message });
  }
};

export const getShow = async (req, res) => {
  try {
    const { movieId } = req.params;
    const theatre = req.query.theatre;
    if (theatre)
      check(
        typeof theatre === 'string' && mongoose.isObjectIdOrHexString(theatre),
        'Invalid theatre',
      );
    const shows = await Show.find({
      movie: movieId,
      ...(await visibleShows(req.query.city)),
      ...(theatre ? { theatre } : {}),
    })
      .select('theatre venue screen showDateTime showPrice')
      .sort({ showDateTime: 1 });
    const movie = await Movie.findById(movieId);
    const dateTime = {};

    shows.forEach((show) => {
      const date = getDateKeyInTimeZone(show.showDateTime);
      if (!dateTime[date]) {
        dateTime[date] = [];
      }
      dateTime[date].push({
        theatre: show.theatre,
        venue: show.venue,
        screen: show.screen,
        price: show.showPrice,
        time: show.showDateTime,
        showId: show._id.toString(),
      });
    });

    res.json({ success: true, movie, dateTime });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

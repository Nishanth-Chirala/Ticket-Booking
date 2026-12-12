import Movie from '../models/Movie.js';
import Show from '../models/Show.js';
import { syncMovieStatuses } from '../utils/movieStatusUtils.js';
import { getDateKeyInTimeZone, parseZonedDateTime } from '../utils/timezoneUtils.js';

export const getNowPlayingMovies = async (req, res) => {
  try {
    await syncMovieStatuses();
    const movies = await Movie.find({
      status: 'Now Playing',
      createdBy: req.user._id,
    }).sort({ createdAt: -1 });
    res.json({ success: true, movies });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

export const addShow = async (req, res) => {
  try {
    const { movieId, showsInput, showPrice } = req.body;
    let movie = await Movie.findOne({ _id: movieId, createdBy: req.user._id });

    if (!movie) {
      return res.status(404).json({
        success: false,
        message: 'Movie not found or not owned by this admin',
      });
    }

    const showsToCreate = [];
    let hasInvalidDate = false;

    showsInput.forEach((show) => {
      const showDate = show.date;
      if (!showDate || !show.time) return; // skip invalid entries

      // Ensure show.time is always treated as an array
      const times = Array.isArray(show.time) ? show.time : [show.time];

      times.forEach((time) => {
        const dateTimeString = `${showDate}T${time}`;
        const showDateTime = parseZonedDateTime(dateTimeString);
        if (
          Number.isNaN(showDateTime.getTime()) ||
          showDateTime.getTime() < Date.now()
        ) {
          hasInvalidDate = true;
          return;
        }
        showsToCreate.push({
          createdBy: req.user._id,
          movie: movieId,
          showDateTime,
          showPrice,
          occupiedSeats: {},
        });
      });
    });

    if (hasInvalidDate) {
      return res.status(400).json({
        success: false,
        message: 'Show date and time cannot be in the past',
      });
    }

    if (showsToCreate.length > 0) {
      await Show.insertMany(showsToCreate);
      await Movie.updateOne(
        { _id: movieId, createdBy: req.user._id },
        { $set: { status: 'Now Playing' } }
      );
    }

    res.json({ success: true, message: 'Show Added Successfully' });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

export const getShows = async (req, res) => {
  try {
    await syncMovieStatuses();
    const shows = await Show.find({ showDateTime: { $gte: new Date() } })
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
    const shows = await Show.find({
      movie: movieId,
      showDateTime: { $gte: new Date() },
    });
    const movie = await Movie.findById(movieId);
    const dateTime = {};

    shows.forEach((show) => {
      const date = getDateKeyInTimeZone(show.showDateTime);
      if (!dateTime[date]) {
        dateTime[date] = [];
      }
      console.log(
        'Show ID being sent to frontend:',
        show._id,
        'Type:',
        typeof show._id,
        'Stringified:',
        show._id.toString()
      );
      dateTime[date].push({ time: show.showDateTime, showId: show._id.toString() });
    });

    res.json({ success: true, movie, dateTime });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

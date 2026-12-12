import Show from '../models/Show.js';
import Movie from '../models/Movie.js';
import { syncMovieStatuses } from '../utils/movieStatusUtils.js';
import { buildMovieDocument } from '../utils/movieUtils.js';

export const createMovie = async (req, res) => {
  try {
    const movieData = buildMovieDocument(req.body);
    movieData.createdBy = req.user._id;

    const movie = await Movie.create(movieData);

    res.json({ success: true, message: 'Movie added successfully', movie });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const listMovies = async (req, res) => {
  try {
    const movies = await Movie.find({}).sort({ createdAt: -1 });
    res.json({ success: true, movies });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const listUpcomingMovies = async (req, res) => {
  try {
    await syncMovieStatuses();
    const movies = await Movie.find({
      status: 'Coming Soon',
      release_date: { $exists: true, $ne: '' },
    }).sort({ release_date: 1 });

    res.json({ success: true, movies });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMovieById = async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);

    if (!movie) {
      return res.status(404).json({ success: false, message: 'Movie not found' });
    }

    res.json({ success: true, movie });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateMovie = async (req, res) => {
  try {
    const movieData = buildMovieDocument(req.body);
    const movie = await Movie.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      movieData,
      { new: true, runValidators: true },
    );

    if (!movie) {
      return res.status(404).json({ success: false, message: 'Movie not found' });
    }

    res.json({ success: true, message: 'Movie updated successfully', movie });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteMovie = async (req, res) => {
  try {
    if (await Show.exists({ movie: req.params.id }))
      return res
        .status(409)
        .json({
          success: false,
          message: 'Movies with scheduled or historical shows must be retained',
        });
    const movie = await Movie.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user._id,
    });

    if (!movie) {
      return res.status(404).json({ success: false, message: 'Movie not found' });
    }

    res.json({ success: true, message: 'Movie deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

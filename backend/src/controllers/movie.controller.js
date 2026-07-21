const { Movie, Category } = require('../models');

const movieInclude = {
  model: Category,
  as: 'category',
  attributes: ['id', 'name'],
};

const getAllMovies = async (req, res) => {
  try {
    const movies = await Movie.findAll({
      include: [movieInclude],
      order: [['createdAt', 'DESC']],
    });

    res.json(movies);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch movies.', error: error.message });
  }
};

const getMovieById = async (req, res) => {
  try {
    const movie = await Movie.findByPk(req.params.id, {
      include: [movieInclude],
    });

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found.' });
    }

    res.json(movie);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch movie.', error: error.message });
  }
};

const createMovie = async (req, res) => {
  try {
    const { title, description, videoUrl, thumbnailUrl, duration, releaseYear, categoryId } =
      req.body;

    if (!title) {
      return res.status(400).json({ message: 'Title is required.' });
    }

    if (categoryId) {
      const category = await Category.findByPk(categoryId);

      if (!category) {
        return res.status(400).json({ message: 'Category not found.' });
      }
    }

    const movie = await Movie.create({
      title,
      description,
      videoUrl,
      thumbnailUrl,
      duration,
      releaseYear,
      categoryId,
    });

    const createdMovie = await Movie.findByPk(movie.id, {
      include: [movieInclude],
    });

    res.status(201).json(createdMovie);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create movie.', error: error.message });
  }
};

const updateMovie = async (req, res) => {
  try {
    const movie = await Movie.findByPk(req.params.id);

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found.' });
    }

    const { title, description, videoUrl, thumbnailUrl, duration, releaseYear, categoryId } =
      req.body;

    if (categoryId) {
      const category = await Category.findByPk(categoryId);

      if (!category) {
        return res.status(400).json({ message: 'Category not found.' });
      }
    }

    await movie.update({
      title: title ?? movie.title,
      description: description ?? movie.description,
      videoUrl: videoUrl ?? movie.videoUrl,
      thumbnailUrl: thumbnailUrl ?? movie.thumbnailUrl,
      duration: duration ?? movie.duration,
      releaseYear: releaseYear ?? movie.releaseYear,
      categoryId: categoryId ?? movie.categoryId,
    });

    const updatedMovie = await Movie.findByPk(movie.id, {
      include: [movieInclude],
    });

    res.json(updatedMovie);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update movie.', error: error.message });
  }
};

const deleteMovie = async (req, res) => {
  try {
    const movie = await Movie.findByPk(req.params.id);

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found.' });
    }

    await movie.destroy();

    res.json({ message: 'Movie deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete movie.', error: error.message });
  }
};

module.exports = {
  getAllMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
};

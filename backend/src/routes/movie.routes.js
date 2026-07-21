const express = require('express');
const {
  getAllMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
} = require('../controllers/movie.controller');
const { authenticate, checkRole } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', getAllMovies);
router.get('/:id', getMovieById);

router.post('/', authenticate, checkRole('ADMIN'), createMovie);
router.put('/:id', authenticate, checkRole('ADMIN'), updateMovie);
router.delete('/:id', authenticate, checkRole('ADMIN'), deleteMovie);

module.exports = router;

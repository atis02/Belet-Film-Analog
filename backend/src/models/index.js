const sequelize = require('../config/database');
const User = require('./User');
const Movie = require('./Movie');
const Category = require('./Category');

Category.hasMany(Movie, {
  foreignKey: 'categoryId',
  as: 'movies',
});

Movie.belongsTo(Category, {
  foreignKey: 'categoryId',
  as: 'category',
});

module.exports = {
  sequelize,
  User,
  Movie,
  Category,
};

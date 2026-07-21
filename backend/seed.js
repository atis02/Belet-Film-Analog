const { Sequelize } = require("sequelize");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");

// Загружаем переменные окружения (.env)
dotenv.config();

// Импортируем настроенные модели из твоего проекта
const { User, Movie, Category, sequelize } = require("./src/models");

async function seed() {
  try {
    // 1. Подключаемся к базе и синхронизируем структуру
    // alter: true обновит таблицы, если они пустые или изменились
    await sequelize.sync({ alter: true });
    console.log("🔄 База данных успешно синхронизирована.");

    // Очищаем старые данные (опционально, чтобы не плодить дубли при тестах)
    await User.destroy({ where: {} });
    await Movie.destroy({ where: {} });
    await Category.destroy({ where: {} });

    // 2. Создаем тестового пользователя (Админа)
    const hashedPassword = await bcrypt.hash("707070", 10);
    const adminUser = await User.create({
      email: "admin@belet.com",
      password: hashedPassword,
      role: "ADMIN",
    });
    console.log("👤 Тестовый админ создан: admin@belet.com / 707070");

    // 3. Создаем категорию фильмов
    const category = await Category.create({
      name: "Боевики",
    });
    console.log(`📁 Создана категория: "${category.name}"`);

    // 4. Добавляем фильм с твоей локальной ссылкой
    // ВАЖНО: Используй .mp4 вместо .avi для работы на мобилке!
    const movie = await Movie.create({
      title: "Охота на воров 2: Пантера",
      description:
        "Большой Ник возвращается на охоту. В этот раз его цель находится в Европе: Донни теперь крутится в коварном и непредсказуемом мире воров и драгоценностей, а также связан со знаменитой мафией «Пантера», с которой планирует грандиозное ограбление крупнейшей в мире алмазной биржи.",
      videoUrl: "http://192.168.100.86:3001/uploads/movie.mp4",
      thumbnailUrl: "http://192.168.100.86:3001/uploads/ohota.webp", // заглушка постера
      duration: 120, // длительность в минутах
      releaseYear: 2026,
      CategoryId: category.id, // Привязываем фильм к созданной категории (Sequelize создаст это поле автоматически)
    });
    console.log(`🎬 Фильм "${movie.title}" успешно добавлен в базу данных!`);

    process.exit(0);
  } catch (error) {
    console.error("❌ Ошибка при заполнении базы данных:", error);
    process.exit(1);
  }
}

seed();

require('dotenv').config();

const os = require('os');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');
const authRoutes = require('./routes/auth.routes');
const movieRoutes = require('./routes/movie.routes');

const getLocalIpAddresses = () => {
  const addresses = [];

  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const iface of interfaces) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }

  return addresses;
};

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/movies', movieRoutes);

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('Database connection established successfully.');

    await sequelize.sync({ alter: true });
    console.log('Database models synchronized.');

    app.listen(PORT, HOST, () => {
      console.log(`Server running on http://localhost:${PORT}`);

      const localIps = getLocalIpAddresses();

      if (localIps.length > 0) {
        console.log('Wi-Fi / LAN access (use in Expo Go):');
        localIps.forEach((ip) => {
          console.log(`  → http://${ip}:${PORT}`);
        });
      } else {
        console.log('No LAN IP found. Check Wi-Fi connection.');
      }
    });
  } catch (error) {
    console.error('Unable to start server:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;

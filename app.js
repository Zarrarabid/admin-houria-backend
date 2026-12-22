const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');

dotenv.config();

// only for your local machine
if (!process.env.VERCEL) {
  require('dns').setServers(['8.8.8.8', '1.1.1.1']);
}

const app = express();
const startupErrors = {};

app.use(cors({
  origin: ['http://localhost:5173', 'https://houria-red.vercel.app'],
  credentials: true,
}));
// Middleware
app.use(express.json());


app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Database
let dbPromise;
const connect = () => {
  if (!dbPromise) {
    dbPromise = Promise.resolve()
      .then(() => require('./config/dbConnect')())
      .then(() => { delete startupErrors.database; })
      .catch((err) => {
        startupErrors.database = err.message;
        console.error('DB error:', err);
        dbPromise = null;
      });
  }
  return dbPromise;
};

// Test route
app.get('/health', async (req, res) => {
  await connect();
  const mongoose = require('mongoose');
  res.json({
    env: {
      MONGO_URI: !!process.env.MONGO_URI,
      MONGODB_URI: !!process.env.MONGODB_URI,
      JWT_SECRET: !!process.env.JWT_SECRET,
    },
    database: ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState],
    errors: startupErrors,
  });
});

app.get('/', (req, res) => res.send('API is running...'));

app.use(async (req, res, next) => {
  await connect();
  next();
});

app.get('/uploads/ids/:name', async (req, res, next) => {
  try {
    const photo = await require('./models/IdPhoto').findById(req.params.name);
    if (!photo) return res.status(404).send('Photo not found');
    res.type(photo.contentType).send(photo.data);
  } catch (err) {
    next(err);
  }
});

// Routes (a broken file is reported instead of crashing the app)
const load = (url, getRouter) => {
  try {
    app.use(url, getRouter());
  } catch (err) {
    startupErrors[url] = err.message;
    console.error(`Failed to load ${url}:`, err);
  }
};

load('/api/merchandise', () => require('./routes/merchandiseRoutes'));
load('/api/falcon_ids', () => require('./routes/falconIdsRoutes'));
load('/api/employee', () => require('./routes/employeeRoutes'));
load('/api/auth', () => require('./routes/authRoutes'));
load('/api/users', () => require('./routes/userRoutes'));
load('/api/roles', () => require('./routes/roleRoutes'));
load('/api/items', () => require('./routes/itemRoutes'));
load('/api/dashboard', () => require('./routes/dashboardRoutes'));
load('/api/loans', () => require('./routes/loanRoutes'));

app.use('/api/expenses', require('./routes/expenseRoutes'));

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  const message = err.code === 11000 ? 'This QID already exists'
    : err.name === 'VersionError' ? 'Record changed, please try again' : err.message;
  const bad = ['ValidationError', 'CastError', 'MulterError'].includes(err.name) || err.code === 11000;
  res.status(err.status || (bad ? 400 : 500)).json({ message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = app;
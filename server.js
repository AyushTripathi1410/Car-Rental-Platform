const path = require('path');
const crypto = require('crypto');

// Read settings from .env when the file exists
try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

const express = require('express');
const session = require('express-session');
const { rateLimit } = require('express-rate-limit');
const { MongoStore } = require('connect-mongo');
const mongoose = require('mongoose');

const seed = require('./config/seed');
const { Photo } = require('./models');
const { requireUserPage, requireAdminPage } = require('./middleware/auth');

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/carproject';
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';

const VIEWS = path.join(__dirname, 'views');
const USER_PAGES = ['cardetails', 'booking', 'payment', 'paymentsuccess', 'cancelbooking', 'bookingstatus', 'feedback'];
const ADMIN_PAGES = ['admindash', 'adminvehicle', 'addcar', 'adminusers', 'adminbook'];

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (COOKIE_SECURE) app.set('trust proxy', 1);

  app.use(express.static(path.join(__dirname, 'public')));

  // Photos uploaded by the admin
  app.get('/images/:name', async (req, res, next) => {
    const photo = await Photo.findById(req.params.name);
    if (!photo) return next();
    res.set({ 'Content-Type': photo.contentType, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=86400' });
    res.send(photo.data);
  });

  // For the hosting service: is the app up and connected to the database?
  app.get('/healthz', (req, res) => {
    const ok = mongoose.connection.readyState === 1;
    res.status(ok ? 200 : 503).json({ ok });
  });

  app.use(express.json());
  app.use(
    session({
      name: 'carrental.sid',
      secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({ client: mongoose.connection.getClient() }),
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: COOKIE_SECURE,
        maxAge: 24 * 60 * 60 * 1000,
      },
    })
  );

  // Nothing below is cached, so the Back button cannot show private pages after logout
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // Pages that need a login
  for (const page of USER_PAGES) {
    app.get(`/${page}.html`, requireUserPage, (req, res) => res.sendFile(path.join(VIEWS, 'user', `${page}.html`)));
  }
  for (const page of ADMIN_PAGES) {
    app.get(`/${page}.html`, requireAdminPage, (req, res) => res.sendFile(path.join(VIEWS, 'admin', `${page}.html`)));
  }

  // "Go to home" on shared pages: the car list when logged in, the front page otherwise
  app.get('/home', (req, res) => res.redirect(req.session.userId ? '/cardetails.html' : '/'));

  // Slow down password guessing
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skipSuccessfulRequests: true,
    message: { error: 'Too many attempts. Please try again in 15 minutes.' },
  });
  app.use(['/api/login', '/api/admin/login'], loginLimit);

  // JSON API
  app.use('/api', require('./routes/auth'));
  app.use('/api/cars', require('./routes/cars'));
  app.use('/api/bookings', require('./routes/bookings'));
  app.use('/api/payments', require('./routes/payments'));
  app.use('/api/feedback', require('./routes/feedback'));
  app.use('/api/admin', require('./routes/admin'));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  app.use((req, res) => res.status(404).send('Page not found. <a href="/home">Go to home</a>'));

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.name === 'MulterError' ? 400 : err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong. Please try again.' : err.message });
  });

  return app;
}

// Refuse to go online with the settings meant for local use
function checkProductionSettings() {
  if (process.env.NODE_ENV !== 'production') return;
  const problems = [];
  if (!process.env.MONGODB_URI) problems.push('MONGODB_URI is missing');
  if (!process.env.SESSION_SECRET) problems.push('SESSION_SECRET is missing');
  if (!COOKIE_SECURE) problems.push('COOKIE_SECURE must be true');
  if ((process.env.ADMIN_PASSWORD || '').length < 10) problems.push('ADMIN_PASSWORD needs at least 10 characters');
  if (problems.length) {
    console.error(`Cannot start in production:\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
}

async function start() {
  checkProductionSettings();
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  } catch (err) {
    console.error('Could not connect to MongoDB. Is it running, and is MONGODB_URI correct?');
    console.error(err.message);
    process.exit(1);
  }
  await seed();
  createApp().listen(PORT, (err) => {
    if (err) {
      console.error(err.message);
      process.exit(1);
    }
    console.log(`Car rental is running at http://localhost:${PORT}`);
  });
}

start();

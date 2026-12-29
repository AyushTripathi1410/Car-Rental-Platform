const { Router } = require('express');
const bcrypt = require('bcryptjs');
const { Admin, User } = require('../models');
const { requireUser } = require('../middleware/auth');
const { text, isEmail, isPhone, isStrongPassword } = require('../utils/validate');

const router = Router();

// A new session id on every login
function startSession(req, data) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      Object.assign(req.session, data);
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

router.post('/register', async (req, res) => {
  const body = req.body || {};
  const user = {
    firstName: text(body.firstName),
    lastName: text(body.lastName),
    email: text(body.email).toLowerCase(),
    licenseNumber: text(body.licenseNumber),
    phone: text(body.phone),
    gender: text(body.gender),
  };
  const password = typeof body.password === 'string' ? body.password : '';

  const fail = (error) => res.status(400).json({ error });
  if (Object.values(user).some((value) => !value) || !password) return fail('Please fill in every field');
  if (!isEmail(user.email)) return fail('Please enter a valid email');
  if (!isPhone(user.phone)) return fail('Phone number must have 10 digits');
  if (!['male', 'female'].includes(user.gender)) return fail('Please choose a gender');
  if (!isStrongPassword(password)) {
    return fail('Password needs at least 8 characters with a number, an uppercase and a lowercase letter');
  }
  if (password !== body.confirmPassword) return fail('PASSWORD DID NOT MATCH');

  try {
    await User.create({ ...user, password: await bcrypt.hash(password, 10) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'EMAIL ALREADY EXISTS. Please log in.' });
    throw err;
  }
  res.status(201).json({ message: 'Registration successful' });
});

router.post('/login', async (req, res) => {
  const email = text(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) return res.status(400).json({ error: 'Please fill the blanks' });

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Incorrect email or password' });
  }
  await startSession(req, { userId: user.id });
  res.json({ message: 'Logged in' });
});

router.post('/admin/login', async (req, res) => {
  const adminId = text(req.body?.adminId);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!adminId || !password) return res.status(400).json({ error: 'Please fill the blanks' });

  const admin = await Admin.findOne({ adminId });
  if (!admin || !(await bcrypt.compare(password, admin.password))) {
    return res.status(401).json({ error: 'Incorrect admin id or password' });
  }
  await startSession(req, { adminId: admin.id });
  res.json({ message: 'Welcome ADMINISTRATOR!' });
});

router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('carrental.sid');
    res.json({ message: 'Logged out' });
  });
});

router.get('/me', requireUser, (req, res) => {
  const { firstName, lastName, email } = req.user;
  res.json({ firstName, lastName, email });
});

module.exports = router;

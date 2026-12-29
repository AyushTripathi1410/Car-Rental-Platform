const crypto = require('crypto');
const path = require('path');
const { Router } = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const { Booking, Car, Counter, Feedback, Payment, Photo, User } = require('../models');
const { requireAdmin } = require('../middleware/auth');
const { text, positiveInt } = require('../utils/validate');

const { STATUS } = Booking;
const router = Router();
router.use(requireAdmin);

const IMAGE_TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const extension = (file) => path.extname(file.originalname).toLowerCase();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, done) => {
    if (extension(file) in IMAGE_TYPES) return done(null, true);
    done(Object.assign(new Error('Please upload a jpg, png or webp image'), { status: 400 }));
  },
});

// Delete bookings together with their payments (ON DELETE CASCADE in the MySQL version)
async function deleteBookings(filter) {
  const bookings = await Booking.find(filter);
  const ids = bookings.map((booking) => booking._id);
  await Payment.deleteMany({ booking: { $in: ids } });
  await Booking.deleteMany({ _id: { $in: ids } });
  return bookings;
}

/* ---------- Cars ---------- */

router.get('/cars', async (req, res) => {
  res.json(await Car.find().sort({ _id: 1 }));
});

router.post('/cars', upload.single('image'), async (req, res) => {
  const body = req.body || {};
  const car = {
    name: text(body.name),
    fuelType: text(body.fuelType),
    capacity: positiveInt(body.capacity),
    price: positiveInt(body.price),
  };
  if (!car.name || !car.fuelType || !car.capacity || !car.price || !req.file) {
    return res.status(400).json({ error: 'Please fill in every field and choose an image' });
  }
  // Photos are kept in MongoDB, because hosts such as Render's free plan wipe files on every restart
  const image = `IMG-${crypto.randomUUID()}${extension(req.file)}`;
  await Photo.create({ _id: image, contentType: IMAGE_TYPES[extension(req.file)], data: req.file.buffer });
  await Car.create({ ...car, _id: await Counter.next('car'), image });
  res.status(201).json({ message: 'New Car Added Successfully!!' });
});

router.delete('/cars/:id', async (req, res) => {
  const id = positiveInt(req.params.id);
  const car = id && (await Car.findByIdAndDelete(id));
  if (!car) return res.status(404).json({ error: 'Car not found' });
  await deleteBookings({ car: id });
  await Photo.deleteOne({ _id: car.image });
  res.json({ message: 'CAR DELETED SUCCESSFULLY' });
});

/* ---------- Users ---------- */

router.get('/users', async (req, res) => {
  res.json(await User.find().sort({ firstName: 1 }));
});

router.delete('/users/:id', async (req, res) => {
  const { id } = req.params;
  const user = mongoose.isValidObjectId(id) && (await User.findByIdAndDelete(id));
  if (!user) return res.status(404).json({ error: 'User not found' });

  await Feedback.deleteMany({ user: user._id });
  const bookings = await deleteBookings({ user: user._id });
  // Cars this user still had out become available again
  const carsOut = bookings.filter((booking) => booking.status === STATUS.APPROVED).map((booking) => booking.car);
  await Car.updateMany({ _id: { $in: carsOut } }, { available: true });
  res.json({ message: 'USER DELETED SUCCESSFULLY' });
});

/* ---------- Feedback ---------- */

router.get('/feedback', async (req, res) => {
  res.json(await Feedback.find().sort({ _id: 1 }).populate('user', 'email'));
});

/* ---------- Bookings ---------- */

router.get('/bookings', async (req, res) => {
  res.json(await Booking.find().sort({ _id: -1 }).populate('user', 'email'));
});

router.post('/bookings/:id/approve', async (req, res) => {
  const id = positiveInt(req.params.id);
  const booking = id && (await Booking.findById(id));
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (booking.status !== STATUS.PENDING) return res.status(409).json({ error: 'ALREADY APPROVED' });

  // Take the car first, in one step, so two bookings can never get the same car
  const car = await Car.findOneAndUpdate({ _id: booking.car, available: true }, { available: false });
  if (!car) return res.status(409).json({ error: 'CAR IS NOT AVAILABLE' });

  const approved = await Booking.findOneAndUpdate({ _id: id, status: STATUS.PENDING }, { status: STATUS.APPROVED });
  if (!approved) {
    // The customer cancelled in the meantime
    await Car.updateOne({ _id: car._id }, { available: true });
    return res.status(409).json({ error: 'This booking has changed. Please reload the page.' });
  }
  res.json({ message: 'APPROVED SUCCESSFULLY' });
});

router.post('/bookings/:id/return', async (req, res) => {
  const id = positiveInt(req.params.id);
  const booking = id && (await Booking.findOneAndUpdate({ _id: id, status: STATUS.APPROVED }, { status: STATUS.RETURNED }));
  if (!booking) {
    const existing = id && (await Booking.findById(id));
    if (!existing) return res.status(404).json({ error: 'Booking not found' });
    const returned = existing.status === STATUS.RETURNED;
    return res.status(409).json({ error: returned ? 'ALREADY CAR IS RETURNED' : 'THIS BOOKING IS NOT APPROVED YET' });
  }
  await Car.updateOne({ _id: booking.car }, { available: true });
  res.json({ message: 'CAR RETURNED SUCCESSFULLY' });
});

module.exports = router;

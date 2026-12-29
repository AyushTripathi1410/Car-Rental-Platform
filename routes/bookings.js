const { Router } = require('express');
const { Booking, Car, Counter, Payment } = require('../models');
const { requireUser } = require('../middleware/auth');
const { text, positiveInt, date, isPhone } = require('../utils/validate');

const { STATUS } = Booking;
const router = Router();
router.use(requireUser);

router.post('/', async (req, res) => {
  const body = req.body || {};
  const carId = positiveInt(body.carId);
  const place = text(body.place);
  const destination = text(body.destination);
  const phone = text(body.phone);
  const duration = positiveInt(body.duration);
  const bookDate = date(body.bookDate);
  const returnDate = date(body.returnDate);

  const fail = (error) => res.status(400).json({ error });
  if (!place || !destination || !phone || !bookDate || !returnDate) return fail('Please fill in every field');
  if (!(duration >= 1 && duration <= 30)) return fail('Duration must be between 1 and 30 days');
  if (!isPhone(phone)) return fail('Phone number must have 10 digits');
  if (returnDate <= bookDate) return fail('Please enter a correct return date');

  const car = carId && (await Car.findOne({ _id: carId, available: true }));
  if (!car) return res.status(404).json({ error: 'This car is not available' });

  const booking = await Booking.create({
    _id: await Counter.next('booking'),
    car: car._id,
    user: req.user._id,
    place,
    bookDate,
    duration,
    phone,
    destination,
    returnDate,
    price: duration * car.price,
  });
  res.status(201).json(booking);
});

// The newest booking of the logged-in user, used by the payment and status pages
router.get('/latest', async (req, res) => {
  const booking = await Booking.findOne({ user: req.user._id }).sort({ _id: -1 }).populate('car', 'name').lean();
  if (!booking) return res.status(404).json({ error: 'THERE ARE NO BOOKING DETAILS' });
  const paid = Boolean(await Payment.exists({ booking: booking._id }));
  res.json({ ...booking, paid });
});

// Cancelling is only possible before payment and approval
router.delete('/:id', async (req, res) => {
  const id = positiveInt(req.params.id);
  const paid = id && (await Payment.exists({ booking: id }));
  const booking =
    id && !paid && (await Booking.findOneAndDelete({ _id: id, user: req.user._id, status: STATUS.PENDING }));
  if (!booking) return res.status(409).json({ error: 'This booking can no longer be cancelled' });
  res.json({ message: 'Booking cancelled' });
});

module.exports = router;

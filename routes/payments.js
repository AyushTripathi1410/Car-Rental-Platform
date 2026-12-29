const { Router } = require('express');
const { Booking, Payment } = require('../models');
const { requireUser } = require('../middleware/auth');
const { text, positiveInt } = require('../utils/validate');

const router = Router();
router.use(requireUser);

// Demo payment: the card is checked for format only and no money is taken.
// To go live, replace this with a payment provider such as Razorpay or Stripe.
router.post('/', async (req, res) => {
  const body = req.body || {};
  const cardNumber = text(body.cardNumber).replace(/[\s-]/g, '');
  const expiry = text(body.expiry).match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  const cvv = text(body.cvv);

  const fail = (error) => res.status(400).json({ error });
  if (!/^\d{14,16}$/.test(cardNumber)) return fail('Please enter a valid card number');
  if (!expiry) return fail('Please enter the expiry date as MM/YY');
  // A card works until the end of its expiry month
  if (new Date(2000 + Number(expiry[2]), Number(expiry[1]), 1) <= new Date()) return fail('This card has expired');
  if (!/^\d{3,4}$/.test(cvv)) return fail('Please enter a valid CVV');

  const bookingId = positiveInt(body.bookingId);
  const booking = bookingId && (await Booking.findOne({ _id: bookingId, user: req.user._id }));
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  try {
    await Payment.create({ booking: booking._id, cardLast4: cardNumber.slice(-4), price: booking.price });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'This booking is already paid' });
    throw err;
  }
  res.status(201).json({ message: 'Payment successful' });
});

module.exports = router;

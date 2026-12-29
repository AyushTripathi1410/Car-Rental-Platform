const { Schema, model } = require('mongoose');

// The full card number, expiry date and CVV are never saved
const paymentSchema = new Schema({
  booking: { type: Number, ref: 'Booking', required: true, unique: true },
  cardLast4: { type: String, required: true },
  price: { type: Number, required: true },
  paidAt: { type: Date, default: Date.now },
});

module.exports = model('Payment', paymentSchema);

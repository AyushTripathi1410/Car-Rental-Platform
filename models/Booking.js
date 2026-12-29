const { Schema, model } = require('mongoose');

const STATUS = {
  PENDING: 'UNDER PROCESSING',
  APPROVED: 'APPROVED',
  RETURNED: 'RETURNED',
};

const bookingSchema = new Schema({
  _id: Number,
  car: { type: Number, ref: 'Car', required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  place: { type: String, required: true },
  bookDate: { type: Date, required: true },
  duration: { type: Number, required: true }, // days
  phone: { type: String, required: true },
  destination: { type: String, required: true },
  returnDate: { type: Date, required: true },
  price: { type: Number, required: true },
  status: { type: String, enum: Object.values(STATUS), default: STATUS.PENDING },
});

module.exports = model('Booking', bookingSchema);
module.exports.STATUS = STATUS;

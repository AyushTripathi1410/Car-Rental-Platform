const { Schema, model } = require('mongoose');

// Gives cars, bookings and feedback short ids (1, 2, 3...), like AUTO_INCREMENT in MySQL
const counterSchema = new Schema({
  _id: String,
  value: { type: Number, default: 0 },
});

counterSchema.statics.next = async function (name) {
  const counter = await this.findOneAndUpdate(
    { _id: name },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return counter.value;
};

module.exports = model('Counter', counterSchema);

const { Schema, model } = require('mongoose');

const carSchema = new Schema({
  _id: Number,
  name: { type: String, required: true },
  fuelType: { type: String, required: true },
  capacity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 1 }, // rupees per day
  image: { type: String, required: true }, // file in public/images, or an uploaded Photo
  available: { type: Boolean, default: true },
});

module.exports = model('Car', carSchema);

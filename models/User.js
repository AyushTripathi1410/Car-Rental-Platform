const { Schema, model } = require('mongoose');

const userSchema = new Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  licenseNumber: { type: String, required: true },
  phone: { type: String, required: true },
  password: { type: String, required: true, select: false }, // bcrypt hash
  gender: { type: String, required: true, enum: ['male', 'female'] },
});

module.exports = model('User', userSchema);

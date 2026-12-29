const { Schema, model } = require('mongoose');

const adminSchema = new Schema({
  adminId: { type: String, required: true, unique: true },
  password: { type: String, required: true }, // bcrypt hash
});

module.exports = model('Admin', adminSchema);

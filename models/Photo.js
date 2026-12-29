const { Schema, model } = require('mongoose');

// Car photos uploaded by the admin
const photoSchema = new Schema({
  _id: String, // file name, such as IMG-....jpg
  contentType: { type: String, required: true },
  data: { type: Buffer, required: true },
});

module.exports = model('Photo', photoSchema);

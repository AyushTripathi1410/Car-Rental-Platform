const { Schema, model } = require('mongoose');

const feedbackSchema = new Schema({
  _id: Number,
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  comment: { type: String, required: true },
});

module.exports = model('Feedback', feedbackSchema);

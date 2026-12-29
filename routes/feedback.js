const { Router } = require('express');
const { Counter, Feedback } = require('../models');
const { requireUser } = require('../middleware/auth');
const { text } = require('../utils/validate');

const router = Router();

router.post('/', requireUser, async (req, res) => {
  const comment = text(req.body?.comment);
  if (!comment) return res.status(400).json({ error: 'Please write a comment' });
  if (comment.length > 6000) return res.status(400).json({ error: 'Comment is too long' });

  await Feedback.create({ _id: await Counter.next('feedback'), user: req.user._id, comment });
  res.status(201).json({ message: 'Feedback sent' });
});

module.exports = router;

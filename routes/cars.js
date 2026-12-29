const { Router } = require('express');
const { Car } = require('../models');
const { requireUser } = require('../middleware/auth');
const { positiveInt } = require('../utils/validate');

const router = Router();
router.use(requireUser);

router.get('/', async (req, res) => {
  res.json(await Car.find({ available: true }).sort({ _id: 1 }));
});

router.get('/:id', async (req, res) => {
  const id = positiveInt(req.params.id);
  const car = id && (await Car.findOne({ _id: id, available: true }));
  if (!car) return res.status(404).json({ error: 'This car is not available' });
  res.json(car);
});

module.exports = router;

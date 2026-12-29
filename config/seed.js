const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { Admin, Car, Counter } = require('../models');

// The cars from the original database
const CARS = [
  { _id: 1, name: 'FERRARI', fuelType: 'PETROL', capacity: 5, price: 5000, image: 'ferrari.jpg' },
  { _id: 2, name: 'LAMBORGHINI', fuelType: 'DIESEL', capacity: 6, price: 7000, image: 'lamborghini.webp' },
  { _id: 3, name: 'PORSCHE', fuelType: 'GAS', capacity: 4, price: 3000, image: 'porsche.jpg' },
  { _id: 4, name: 'SWIFT', fuelType: 'DIESEL', capacity: 5, price: 1000, image: 'swift.jpg' },
];

// Runs on every start, but only adds data when the database is new (no admin yet)
module.exports = async function seed() {
  await Promise.all(Object.values(mongoose.models).map((model) => model.init())); // build unique indexes

  if (await Admin.exists({})) return;

  for (const car of CARS) {
    await Car.updateOne({ _id: car._id }, { $setOnInsert: car }, { upsert: true });
  }
  await Counter.updateOne({ _id: 'car' }, { $max: { value: CARS.length } }, { upsert: true });

  const adminId = process.env.ADMIN_ID || 'ADMIN';
  const adminPassword = process.env.ADMIN_PASSWORD || 'ADMIN';
  await Admin.create({ adminId, password: await bcrypt.hash(adminPassword, 10) });

  console.log(`New database: added ${CARS.length} cars and the admin account "${adminId}"`);
};

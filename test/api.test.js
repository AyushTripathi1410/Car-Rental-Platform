// Starts the app on a new, empty database and walks through the main steps.
// Needs a running MongoDB. The test database is deleted afterwards.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const mongoose = require('mongoose');

const PORT = 3999;
const BASE = `http://127.0.0.1:${PORT}`;
const SERVER = process.env.TEST_MONGODB_SERVER || 'mongodb://127.0.0.1:27017';
const MONGODB_URI = `${SERVER}/carproject-test-${Date.now()}`;
let server;

// A visitor with their own login cookie
function visitor() {
  let cookie = '';
  return async (method, url, body) => {
    const headers = { cookie };
    if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const res = await fetch(BASE + url, {
      method,
      headers,
      redirect: 'manual',
      body: body instanceof FormData ? body : body && JSON.stringify(body),
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const isJson = (res.headers.get('content-type') || '').includes('json');
    return { status: res.status, headers: res.headers, data: isJson ? await res.json() : await res.arrayBuffer() };
  };
}

const PASSWORD = 'Passw0rdx';
const person = (email) => ({
  firstName: 'Test', lastName: 'User', email, licenseNumber: 'T1', phone: '9000000001', gender: 'male',
  password: PASSWORD, confirmPassword: PASSWORD,
});
const booking = (changes) => ({
  carId: 2, place: 'Noida', destination: 'Agra', phone: '9000000001', duration: 5,
  bookDate: '2030-01-01', returnDate: '2030-01-06', ...changes,
});
const card = (bookingId) => ({ bookingId, cardNumber: '4111-1111-1111-1111', expiry: '12/40', cvv: '123' });

async function customer(email) {
  const call = visitor();
  assert.equal((await call('POST', '/api/register', person(email))).status, 201);
  assert.equal((await call('POST', '/api/login', { email, password: PASSWORD })).status, 200);
  return call;
}

async function admin() {
  const call = visitor();
  assert.equal((await call('POST', '/api/admin/login', { adminId: 'ADMIN', password: 'ADMIN' })).status, 200);
  return call;
}

before(async () => {
  const env = { ...process.env, NODE_ENV: 'test', PORT, MONGODB_URI, ADMIN_ID: 'ADMIN', ADMIN_PASSWORD: 'ADMIN', COOKIE_SECURE: 'false' };
  server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: ['ignore', 'ignore', 'inherit'] });
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw new Error('The app did not start');
    if (await fetch(`${BASE}/healthz`).then((res) => res.ok, () => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('The app did not start in time');
});

after(async () => {
  server?.kill();
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('registration and login', async () => {
  const call = await customer('one@example.com');
  assert.equal((await call('GET', '/api/me')).data.email, 'one@example.com');
  assert.equal((await call('POST', '/api/register', person('ONE@example.com'))).status, 409);
  assert.equal((await call('POST', '/api/register', { ...person('x@example.com'), password: 'weak' })).status, 400);
  assert.equal((await call('POST', '/api/login', { email: { $ne: null }, password: { $ne: null } })).status, 400);
  await call('POST', '/api/logout');
  assert.equal((await call('GET', '/api/me')).status, 401);
});

test('private pages and admin actions need the right login', async () => {
  const guest = visitor();
  assert.equal((await guest('GET', '/cardetails.html')).headers.get('location'), '/');
  assert.equal((await guest('GET', '/adminbook.html')).headers.get('location'), '/adminlogin.html');
  const call = await customer('two@example.com');
  assert.equal((await call('GET', '/api/admin/users')).status, 401);
  assert.equal((await call('DELETE', '/api/admin/cars/1')).status, 401);
});

test('book, pay, approve and return a car', async () => {
  const call = await customer('three@example.com');
  const other = await customer('four@example.com');
  const boss = await admin();

  assert.equal((await call('POST', '/api/bookings', booking({ duration: 31 }))).status, 400);
  assert.equal((await call('POST', '/api/bookings', booking({ returnDate: '2030-01-01' }))).status, 400);

  const first = (await call('POST', '/api/bookings', booking())).data;
  assert.equal(first.price, 35000);
  const second = (await other('POST', '/api/bookings', booking())).data;

  assert.equal((await other('DELETE', `/api/bookings/${first._id}`)).status, 409); // not theirs
  assert.equal((await other('POST', '/api/payments', card(first._id))).status, 404);
  assert.equal((await call('POST', '/api/payments', { ...card(first._id), expiry: '01/20' })).status, 400);
  assert.equal((await call('POST', '/api/payments', card(first._id))).status, 201);
  assert.equal((await call('POST', '/api/payments', card(first._id))).status, 409);
  assert.equal((await call('DELETE', `/api/bookings/${first._id}`)).status, 409); // already paid

  const act = (id, action) => boss('POST', `/api/admin/bookings/${id}/${action}`);
  assert.equal((await act(first._id, 'return')).status, 409);
  assert.equal((await act(first._id, 'approve')).status, 200);
  assert.equal((await act(second._id, 'approve')).status, 409); // the car is out
  assert.ok(!(await call('GET', '/api/cars')).data.some((car) => car._id === 2));
  assert.equal((await act(first._id, 'return')).status, 200);
  assert.equal((await call('GET', '/api/bookings/latest')).data.status, 'RETURNED');
  assert.ok((await call('GET', '/api/cars')).data.some((car) => car._id === 2));
  assert.equal((await other('DELETE', `/api/bookings/${second._id}`)).status, 200);
});

test('admin adds a car with a photo and deletes it', async () => {
  const boss = await admin();
  const bytes = Buffer.from('not really a photo');
  const form = (fileName) => {
    const data = new FormData();
    for (const [key, value] of Object.entries({ name: 'THAR', fuelType: 'DIESEL', capacity: 4, price: 2500 })) data.set(key, value);
    data.set('image', new Blob([bytes]), fileName);
    return data;
  };
  assert.equal((await boss('POST', '/api/admin/cars', form('car.svg'))).status, 400);
  assert.equal((await boss('POST', '/api/admin/cars', form('car.png'))).status, 201);

  const car = (await boss('GET', '/api/admin/cars')).data.find((item) => item.name === 'THAR');
  const photo = await boss('GET', `/images/${car.image}`);
  assert.equal(photo.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(photo.data), bytes);

  assert.equal((await boss('DELETE', `/api/admin/cars/${car._id}`)).status, 200);
  assert.equal((await boss('GET', `/images/${car.image}`)).status, 404);
});

test('deleting a user removes their bookings and frees the car', async () => {
  const call = await customer('five@example.com');
  const boss = await admin();
  const { _id } = (await call('POST', '/api/bookings', booking({ carId: 3 }))).data;
  await call('POST', '/api/feedback', { comment: 'Good service' });
  await boss('POST', `/api/admin/bookings/${_id}/approve`);

  const user = (await boss('GET', '/api/admin/users')).data.find((item) => item.email === 'five@example.com');
  assert.equal(user.password, undefined);
  assert.equal((await boss('DELETE', `/api/admin/users/${user._id}`)).status, 200);
  assert.ok(!(await boss('GET', '/api/admin/bookings')).data.some((item) => item._id === _id));
  assert.equal((await boss('GET', '/api/admin/feedback')).data.length, 0);
  assert.equal((await boss('GET', '/api/admin/cars')).data.find((item) => item._id === 3).available, true);
  assert.equal((await call('GET', '/api/me')).status, 401);
});

test('too many wrong passwords are blocked', async () => {
  const guest = visitor();
  const statuses = [];
  for (let i = 0; i < 22; i++) {
    statuses.push((await guest('POST', '/api/admin/login', { adminId: 'ADMIN', password: 'wrong' })).status);
  }
  assert.equal(statuses[0], 401);
  assert.equal(statuses.at(-1), 429);
});

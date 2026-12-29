# Car Rental

A car rental website. Customers register, book a car and make a demo payment. The admin approves bookings and manages
cars, users and feedback.

Built with HTML, CSS, JavaScript, Node.js, Express and MongoDB. 
| | |
| --- | --- |
| ![Home page](docs/screenshots/home.jpg) | ![Car list](docs/screenshots/cars.jpg) |
| ![Demo payment](docs/screenshots/payment.jpg) | ![Admin bookings](docs/screenshots/admin-bookings.jpg) |

**More documents:** [API](docs/API.md) · [Deployment](docs/DEPLOYMENT.md)

## Features

- Customer registration and login, with passwords stored as bcrypt hashes
- Separate customer and admin access, using sessions saved in MongoDB
- Booking, demo payment, cancelling and booking status
- Admin pages for cars (with photo upload), users, feedback and booking requests
- A car can never be approved for two bookings at the same time
- Limit on wrong password attempts

## Run it

You need [Node.js](https://nodejs.org) 20.19 or newer, and MongoDB: either
[MongoDB Community Server](https://www.mongodb.com/try/download/community) on your computer or a MongoDB Atlas database.

1. Open a terminal in this folder and run:

   ```
   npm install
   npm start
   ```

2. Open http://localhost:3000

The first start creates the `carproject` database with four cars and the admin account.

**Admin login on your own computer:** `ADMIN` / `ADMIN`. The admin page has its own login: use the ADMIN LOGIN button, not
the customer form.

### Settings

Local use needs no settings. To change something, copy `.env.example` to `.env` and edit it:

- **MongoDB Atlas:** put your connection string in `MONGODB_URI`.
- **Admin password:** `ADMIN_ID` and `ADMIN_PASSWORD` are read only on the first start with an empty database. To change
  them later, delete the document in the `admins` collection and restart.
- **Online:** see [Deployment](docs/DEPLOYMENT.md). With `NODE_ENV=production` the app refuses to start with weak settings.

## Tests

With MongoDB running:

```
npm test
```

The tests start the app on a temporary database, check registration, login, booking, payment, approval, photo upload and
access rules, and delete that database at the end. GitHub runs them on every push (`.github/workflows/test.yml`).

## Folders

```
server.js        starts the app
config/seed.js   first cars and admin account
models/          MongoDB collections (Mongoose)
routes/          JSON API
middleware/      login checks
utils/           form checks
public/          public pages, css, browser js, images
views/user/      pages that need a customer login
views/admin/     pages that need an admin login
test/            automatic tests
docs/            API and deployment documents
render.yaml      settings for hosting on Render
```


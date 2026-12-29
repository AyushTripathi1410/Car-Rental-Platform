# Car Rental

A car rental website. Customers register, book a car and make a demo payment. The admin approves bookings and manages
cars, users and feedback.

Built with HTML, CSS, JavaScript, Node.js, Express and MongoDB. It is a rebuild of an earlier PHP + MySQL version of the
same project.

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

## Old file -> new file

| PHP project | This project |
| --- | --- |
| `connection.php`, `carproject.sql` | `server.js`, `models/`, `config/seed.js` |
| `index.php` | `public/index.html`, `routes/auth.js` |
| `register.php` | `public/register.html`, `routes/auth.js` |
| `cardetails.php` | `views/user/cardetails.html`, `routes/cars.js` |
| `booking.php` | `views/user/booking.html`, `routes/bookings.js` |
| `payment.php`, `main.js` | `views/user/payment.html`, `routes/payments.js` |
| `psucess.php` | `views/user/paymentsuccess.html` |
| `cancelbooking.php` | `views/user/cancelbooking.html`, `routes/bookings.js` |
| `bookinstatus.php` | `views/user/bookingstatus.html`, `routes/bookings.js` |
| `feedback/Feedbacks.php` | `views/user/feedback.html`, `routes/feedback.js` |
| `adminlogin.php` | `public/adminlogin.html`, `routes/auth.js` |
| `admindash.php`, `adminvehicle.php`, `adminusers.php`, `adminbook.php` | `views/admin/`, `routes/admin.js` |
| `addcar.php`, `upload.php` | `views/admin/addcar.html`, `routes/admin.js` |
| `approve.php`, `adminreturn.php`, `deletecar.php`, `deleteuser.php` | `routes/admin.js` |
| `aboutus.html`, `aboutus2.html` | `public/aboutus.html` |
| `contactus.html`, `contactus2.html` | `public/contactus.html` |

`process.php` and `feedback.html` were not used by the original site and were left out.

## What is different from the original

- Admin pages and actions need an admin login. In the PHP version anyone with the link could open them.
- Passwords are stored as bcrypt hashes instead of MD5.
- Only the last 4 digits of a card are stored. The original saved the full number and CVV.
- A booking can be cancelled only before it is paid or approved, and marked returned only after it is approved.
- Logout really ends the session.
- Uploaded car photos are stored in MongoDB. They can be jpg, png or webp, up to 5 MB. SVG is no longer accepted.
- The customer records in the original SQL file were not copied, because they hold personal details.
- Spelling mistakes in the car data are corrected, and the Swift has 5 seats instead of 22.

## What works the same as the original

- Payment is a demo. No money is taken.
- The contact form is only a design and does not send a message.
- Booking date is always today. The price is duration x price per day, and the return date is not compared with the
  duration.
- The status page shows only the newest booking.

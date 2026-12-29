# API

All addresses start with `/api`. Requests and answers are JSON, except the photo upload, which is a form.

Login uses a session cookie, `carrental.sid`, which the browser sends by itself.

Errors look like this, with a matching HTTP status:

```json
{ "error": "This car is not available" }
```

| Status | Meaning |
| --- | --- |
| 400 | Something in the request is missing or wrong |
| 401 | Login needed, or wrong login details |
| 404 | Not found |
| 409 | Not possible in the current state, such as paying twice |
| 429 | Too many wrong passwords. Try again in 15 minutes |

## Account

| Method | Address | Login | What it does |
| --- | --- | --- | --- |
| POST | `/api/register` | - | Create a customer |
| POST | `/api/login` | - | Customer login: `email`, `password` |
| POST | `/api/admin/login` | - | Admin login: `adminId`, `password` |
| POST | `/api/logout` | - | End the session |
| GET | `/api/me` | Customer | Name and email of the logged-in customer |

`POST /api/register`

```json
{
  "firstName": "Asha",
  "lastName": "Rao",
  "email": "asha@example.com",
  "licenseNumber": "DEMO123",
  "phone": "9000000001",
  "gender": "female",
  "password": "Example123",
  "confirmPassword": "Example123"
}
```

The password needs at least 8 characters with a number, an uppercase and a lowercase letter.

## Cars and bookings

| Method | Address | Login | What it does |
| --- | --- | --- | --- |
| GET | `/api/cars` | Customer | Available cars |
| GET | `/api/cars/:id` | Customer | One available car |
| POST | `/api/bookings` | Customer | Book a car |
| GET | `/api/bookings/latest` | Customer | Newest booking, with `paid` true or false |
| DELETE | `/api/bookings/:id` | Customer | Cancel, only before payment and approval |
| POST | `/api/payments` | Customer | Demo payment for a booking |
| POST | `/api/feedback` | Customer | Send feedback: `comment` |

`POST /api/bookings`

```json
{
  "carId": 2,
  "place": "Noida",
  "destination": "Agra",
  "phone": "9000000001",
  "bookDate": "2030-01-01",
  "duration": 5,
  "returnDate": "2030-01-06"
}
```

`duration` is 1 to 30 days. The server works out the price: duration x price per day.

`POST /api/payments`

```json
{ "bookingId": 1, "cardNumber": "4111 1111 1111 1111", "expiry": "12/30", "cvv": "123" }
```

No money is taken. Only the last 4 digits of the card are stored.

## Admin

Every address here needs the admin login.

| Method | Address | What it does |
| --- | --- | --- |
| GET | `/api/admin/cars` | All cars |
| POST | `/api/admin/cars` | Add a car. Form fields: `name`, `fuelType`, `capacity`, `price`, `image` |
| DELETE | `/api/admin/cars/:id` | Delete a car, its photo and its bookings |
| GET | `/api/admin/users` | All customers |
| DELETE | `/api/admin/users/:id` | Delete a customer with their bookings and feedback |
| GET | `/api/admin/feedback` | All feedback |
| GET | `/api/admin/bookings` | All bookings, newest first |
| POST | `/api/admin/bookings/:id/approve` | Approve a booking. The car becomes unavailable |
| POST | `/api/admin/bookings/:id/return` | Mark the car as returned. It becomes available again |

A booking goes through these states: `UNDER PROCESSING` -> `APPROVED` -> `RETURNED`.

## Health check

`GET /healthz` answers `200 {"ok":true}` when the app is connected to MongoDB, otherwise `503`.

# Deployment

The project is set up for [Render](https://render.com) with a [MongoDB Atlas](https://www.mongodb.com/atlas) database.

## Before you start

A deployed site can be opened by anyone on the internet, and it stores names, phone numbers and license numbers.

- If your organization has rules about putting code or data online, get its approval first.
- Keep the GitHub repository private. Render can deploy from a private repository.
- Never commit `.env`, passwords or the database address.

## 1. Database

1. Create a cluster in MongoDB Atlas.
2. Under **Database Access**, add a user that can read and write only the `carproject` database.
3. Under **Network Access**, allow the outbound IP addresses that Render shows for your service.
4. Copy the connection string and add the database name `carproject` before the `?`.

## 2. App

1. In Render, create a **Blueprint** and choose this repository. Render reads `render.yaml`.
2. Fill in the values it asks for:

   | Setting | Value |
   | --- | --- |
   | `MONGODB_URI` | The Atlas connection string |
   | `ADMIN_ID` | Your admin id |
   | `ADMIN_PASSWORD` | At least 10 characters, not used anywhere else |

3. `SESSION_SECRET`, `NODE_ENV` and `COOKIE_SECURE` are set by `render.yaml`.
4. Deploy, then open `/healthz`. It should show `{"ok":true}`.

Automatic deploys are off, so a push does not change the live site. Use **Manual Deploy** when you are ready.

If the app does not start, the log lists the settings that are missing or too weak.

## Good to know

- **Free plan:** the service sleeps after 15 minutes without visitors, and the next visit takes about a minute to open.
  Local files are also lost at that point, which is why uploaded photos are stored in MongoDB.
  See [Render's free plan limits](https://render.com/docs/free).
- **Admin password:** it is read only when the database is new. To change it, delete the document in the `admins`
  collection, update `ADMIN_PASSWORD`, and restart.
- **Payment is a demo.** Connect a payment provider before using the site for real rentals.
- **Vercel:** not set up. This app is one server that keeps running, which suits Render. Vercel would need changes to
  `server.js`.

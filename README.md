# Ember & Grain — Restaurant OS

An internship Task 04 restaurant-management project built with Next.js, React, Express, and MongoDB. It combines guest-facing menu/order/reservation pages with a staff workspace and a REST API.

## Feature inventory

### Guest experience

- Restaurant landing page and menu, with dish categories, search, prices, descriptions, availability, and cart quantity controls.
- Table-specific menu links use a `?table=T01` query parameter; guests can review an order, enter contact details, select a payment preference, and submit it.
- Order requests are validated and saved to MongoDB with item/price snapshots, table number, notes, subtotal, tax, and total.
- Reservation request form for guest name, phone, email, date, time, party size, and notes. The API validates the request and stores it with an `Awaiting` status.
- Order-tracking and confirmation screens are present. The tracking page is currently sample/demo content rather than a live view of a specific order.

### Staff and administration

- First-owner setup, sign-in, and sign-out. Passwords are hashed; authenticated sessions use an HTTP-only cookie.
- Role definitions for Owner, Manager, Waiter, Head chef, Sous chef, and Cashier, with role checks on protected API routes.
- Workspace pages for dashboard, menu, inventory, tables/QR, orders, reservations, staff, and reports.
- Orders are loaded from the API for authorized staff; the orders page supports search, status filtering, and page navigation. The kitchen screen can advance order statuses.
- QR codes can be displayed for table ordering links.
- Responsive layouts for guest and restaurant screens.

### API and data

- MongoDB/Mongoose models for menu items, orders, tables, reservations, inventory, and staff.
- REST API capabilities for reading, creating, updating, and deleting supported resources, with role-based access, validation, search, filters, and paginated responses.
- Public order and reservation submission endpoints; authenticated endpoints for staff operations and dashboard summary data.
- Menu image upload endpoint accepts JPG, PNG, or WebP files up to 5 MB.
- SMTP email notifications for new orders and reservation requests. Notifications are attempted for the restaurant and, when an address is provided, the guest. The API reports sent, failed, or unconfigured delivery without discarding the saved request.
- Optional local seed script adds example menu items, orders, tables, inventory, and legacy staff records. Seeded staff have no default password; create the first owner through the setup page.
- Guests land on a public restaurant page and can browse the menu, place orders, and request reservations without creating an account. Staff use the separate **Staff sign in** link.

## Demo and current limitations

- Several staff/admin screens and dialogs still show sample data or demo interactions. In particular, reports/charts, floor/table views, inventory/staff/reservation administration, and billing are not all fully connected to their database APIs.
- Order tracking is not connected to a live order status.
- Payment options are descriptive only. No card or wallet payment is processed; connect a payment provider before accepting online payments.
- The image API stores uploads on local disk under `server/uploads`. Use persistent storage or cloud object storage before deploying to ephemeral or multi-instance hosts.
- SMTP delivery must be verified with the production provider. Never commit SMTP credentials. If an app password has been exposed, revoke it and replace it privately.
- MongoDB Atlas and application hosting are not provisioned by this repository.

## Run locally

1. Install Node.js 20.19+ and MongoDB Community Server, then start MongoDB.
2. Copy `.env.example` to `.env`. The default database URI is `mongodb://127.0.0.1:27017/ember_table`.
3. From the project root (`D:\devixo-4`), install dependencies with `npm.cmd install`.
4. Optionally run `npm.cmd run db:seed` to add sample records.
5. From the same project root, run `npm.cmd run dev`, then open `http://localhost:3000`.
6. The restaurant home page is public. Guests can order or request a reservation without signing in. To set up or access the staff workspace, select **Staff sign in** at the top of the home page; if no owner exists, create the first owner there. Choose a private password; credentials are not included in this repository.

The web app runs on port 3000 and the Express API on port 4000. Next.js proxies `/api` and `/uploads` to the API. MongoDB must be running. A `localhost` QR link only works on the computer running the app; use its LAN address for guest phones on restaurant Wi-Fi.

Guest orders are public and do not require sign-in, but the selected table must exist in MongoDB. For a fresh database, run `npm.cmd run db:seed` to add the example menu and tables before testing guest ordering.

In Windows PowerShell, `npm` may resolve to `npm.ps1`, which can be blocked by the execution policy. Use `npm.cmd` instead; do not lower your system execution policy just to run this project. The VS Code task **Start Restaurant App** also runs the command from the workspace root. Do not start it from the `server` subfolder.

## Email setup

Configure SMTP values in `.env`. For Gmail, create an app password:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-gmail-address@gmail.com
SMTP_PASSWORD=your-gmail-app-password
EMAIL_FROM="Restaurant <your-gmail-address@gmail.com>"
RESTAURANT_EMAIL=address-that-receives-restaurant-alerts@example.com
```

Keep credentials private. Orders and reservations remain saved if email delivery fails; check the returned notification status and server logs.

## Deployment requirements

Use a hosted MongoDB database such as MongoDB Atlas and deploy both the Express API and Next.js app. Configure these values in the hosting providers' private environment settings:

- `MONGODB_URI`: hosted MongoDB connection string. Allow the API host's outbound IP in Atlas.
- `SESSION_SECRET`: long, random secret; use the same value across API instances.
- `API_PROXY_URL`: public base URL of the deployed Express API; required during production Next.js build and runtime.
- `APP_ORIGIN`: public web app origin, for example `https://restaurant.example.com`.
- `PORT`: port supplied by the API host.
- SMTP settings above, using production credentials.
- `TAX_RATE`: optional; defaults to `0.05`.

Production API startup refuses to fall back to local MongoDB, and production Next.js builds require `API_PROXY_URL`. Persistent image storage and actual production deployment remain to be configured.

## Windows and VS Code troubleshooting

- If VS Code reports TypeScript configuration warnings, run **TypeScript: Select TypeScript Version** from the Command Palette and choose **Use Workspace Version**. Next.js manages required TypeScript options such as `esModuleInterop`.
- If a hydration warning appears only in your regular browser, test in a private/incognito window or disable extensions that modify page HTML (such as grammar, translation, or password-manager extensions). The root layout is static; don't suppress the warning unless an intentional server/client difference is identified.

## Validation

```powershell
npm.cmd run lint
npm.cmd run build
```

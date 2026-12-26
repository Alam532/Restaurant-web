const nodemailer = require("nodemailer");

let transporter;

function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD || !process.env.EMAIL_FROM) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user: SMTP_USER, pass: SMTP_PASSWORD }
    });
  }
  return transporter;
}

async function sendRestaurantEmail({ to, subject, text }) {
  const mailer = getTransporter();
  if (!mailer) return { status: "not_configured" };
  try {
    await mailer.sendMail({ from: process.env.EMAIL_FROM, to, subject, text });
    return { status: "sent" };
  } catch (error) {
    console.error("Email notification could not be sent:", error.message);
    return { status: "failed" };
  }
}

function orderText(order) {
  const items = order.items.map((item) => `${item.quantity} × ${item.name}${item.note ? ` — ${item.note}` : ""}`).join("\n");
  return `Order ${order.orderNumber}\nTable: ${order.tableNumber}\nGuest: ${order.customerName}\n\n${items}\n\nTotal: Rs ${order.total}`;
}

async function notifyNewOrder(order) {
  const text = orderText(order);
  const restaurantEmail = process.env.RESTAURANT_EMAIL;
  const [restaurant, guest] = await Promise.all([
    restaurantEmail
      ? sendRestaurantEmail({ to: restaurantEmail, subject: `New restaurant order ${order.orderNumber}`, text })
      : Promise.resolve({ status: "not_configured" }),
    order.customerEmail
      ? sendRestaurantEmail({ to: order.customerEmail, subject: `Order received: ${order.orderNumber}`, text })
      : Promise.resolve({ status: "not_requested" })
  ]);
  return { restaurant, guest };
}

async function notifyReservation(reservation) {
  const text = `Reservation request\nGuest: ${reservation.guestName}\nPhone: ${reservation.phone}\nEmail: ${reservation.email || "Not provided"}\nDate: ${new Date(reservation.date).toISOString().slice(0, 10)}\nTime: ${reservation.time}\nGuests: ${reservation.guests}\nNote: ${reservation.note || "None"}\n\nStatus: Awaiting confirmation`;
  const restaurantEmail = process.env.RESTAURANT_EMAIL;
  const [restaurant, guest] = await Promise.all([
    restaurantEmail
      ? sendRestaurantEmail({ to: restaurantEmail, subject: "New reservation request", text })
      : Promise.resolve({ status: "not_configured" }),
    reservation.email
      ? sendRestaurantEmail({ to: reservation.email, subject: "We received your table request", text })
      : Promise.resolve({ status: "not_requested" })
  ]);
  return { restaurant, guest };
}

module.exports = { notifyNewOrder, notifyReservation };

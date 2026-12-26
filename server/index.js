const express = require("express");
const mongoose = require("mongoose");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const multer = require("multer");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const { MenuItem, Order, Table, Reservation, Inventory, Staff } = require("./models");
const { authenticate, registerAuthRoutes, requireRoles } = require("./auth");
const { notifyNewOrder, notifyReservation } = require("./email");

const app = express();
const port = Number(process.env.PORT || 4000);
const mongoUri = process.env.MONGODB_URI || (process.env.NODE_ENV === "production" ? "" : "mongodb://127.0.0.1:27017/ember_table");
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const authenticated = authenticate(asyncRoute);
const ownerManager = requireRoles("Owner", "Manager");
const kitchenRoles = requireRoles("Owner", "Manager", "Head chef", "Sous chef");
const floorRoles = requireRoles("Owner", "Manager", "Waiter");
const uploadDirectory = path.resolve(__dirname, "uploads");

if (process.env.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be set in production.");
}
if (process.env.NODE_ENV === "production" && !mongoUri) {
  throw new Error("MONGODB_URI must be set to a hosted MongoDB database in production.");
}

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use((req, res, next) => {
  const allowedOrigins = [
    process.env.APP_ORIGIN,
    ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:3000", "http://127.0.0.1:3000"])
  ].filter(Boolean);
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  }
  if (req.method === "OPTIONS") {
    if (origin && !allowedOrigins.includes(origin)) return res.sendStatus(403);
    return res.sendStatus(204);
  }
  next();
});

fs.mkdirSync(uploadDirectory, { recursive: true });
app.use("/uploads", express.static(uploadDirectory, {
  dotfiles: "deny",
  index: false,
  setHeaders(res) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  }
}));

app.get("/api/health", (_req, res) => res.json({
  status: mongoose.connection.readyState === 1 ? "ok" : "database_disconnected",
  database: mongoose.connection.name || "ember_table",
  mode: process.env.NODE_ENV === "production" ? "hosted" : "local"
}));

registerAuthRoutes(app, asyncRoute);

function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function cleanText(value, field, maxLength, { required = false } = {}) {
  if (typeof value !== "string") {
    if (required) throw badRequest(`${field} is required.`);
    return "";
  }
  const result = value.trim();
  if (required && !result) throw badRequest(`${field} is required.`);
  if (result.length > maxLength) throw badRequest(`${field} must be ${maxLength} characters or fewer.`);
  return result;
}

function pickFields(body, fields) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw badRequest("Request body must be an object.");
  return Object.fromEntries(fields.filter((field) => Object.prototype.hasOwnProperty.call(body, field))
    .map((field) => [field, body[field]]));
}

function validateMenuImage(payload) {
  if (payload.imageUrl === undefined || payload.imageUrl === "") return;
  if (typeof payload.imageUrl !== "string" ||
    !/^\/uploads\/[0-9a-f-]+\.(?:jpg|png|webp)$/i.test(payload.imageUrl)) {
    throw badRequest("Choose a restaurant photo uploaded through the menu editor.");
  }
}

function pagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 50));
  return { page, limit, skip: (page - 1) * limit };
}

function searchFilter(query, fields) {
  const filter = {};
  if (query.q) {
    const escaped = String(query.q).trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (escaped) filter.$or = fields.map((field) => ({ [field]: { $regex: escaped, $options: "i" } }));
  }
  for (const field of ["category", "status", "available", "role", "department"]) {
    if (query[field] !== undefined) filter[field] = query[field];
  }
  if (query.from || query.to) {
    const date = {};
    if (query.from) date.$gte = new Date(query.from);
    if (query.to) date.$lte = new Date(query.to);
    if (Object.values(date).some((value) => Number.isNaN(value.getTime()))) throw badRequest("Date filters must be valid dates.");
    filter.createdAt = date;
  }
  return filter;
}

function registerResourceRoutes(pathname, Model, {
  searchFields,
  sort = { createdAt: -1 },
  readAccess = authenticated,
  writeAccess = ownerManager,
  registerRead = true,
  allowDelete = true,
  createFields,
  updateFields = createFields,
  prepareCreate
}) {
  if (registerRead) {
    app.get(pathname, readAccess, asyncRoute(async (req, res) => {
      const { page, limit, skip } = pagination(req.query);
      const filter = searchFilter(req.query, searchFields);
      const [data, total] = await Promise.all([
        Model.find(filter).sort(sort).skip(skip).limit(limit).lean(),
        Model.countDocuments(filter)
      ]);
      res.json({ data, total, page, limit, pages: Math.ceil(total / limit) });
    }));
  }
  if (createFields) {
    app.post(pathname, authenticated, writeAccess, asyncRoute(async (req, res) => {
      const payload = pickFields(req.body, createFields);
      if (pathname === "/api/menu") validateMenuImage(payload);
      if (prepareCreate) await prepareCreate(payload, req);
      const record = await Model.create(payload);
      res.status(201).json(record);
    }));
  }
  app.patch(`${pathname}/:id`, authenticated, writeAccess, asyncRoute(async (req, res) => {
    const payload = pickFields(req.body, updateFields || []);
    if (!Object.keys(payload).length) throw badRequest("Provide at least one supported field to update.");
    if (pathname === "/api/orders" &&
      ["paid", "paymentMethod"].some((field) => Object.prototype.hasOwnProperty.call(payload, field)) &&
      !["Owner", "Manager", "Cashier"].includes(req.authUser.role)) {
      return res.status(403).json({ error: "Only a manager or cashier can record order payments." });
    }
    if (pathname === "/api/orders" && Object.prototype.hasOwnProperty.call(payload, "status") && req.authUser.role === "Cashier") {
      return res.status(403).json({ error: "Cashiers cannot change kitchen order status." });
    }
    if (pathname === "/api/orders" && Object.prototype.hasOwnProperty.call(payload, "paid") && payload.paid !== true) {
      throw badRequest("This endpoint records collected payments only; refunds require a separate workflow.");
    }
    if (pathname === "/api/menu") validateMenuImage(payload);
    const record = await Model.findByIdAndUpdate(req.params.id, payload, {
      new: true, runValidators: true, context: "query"
    });
    if (!record) return res.status(404).json({ error: "Record not found." });
    res.json(record);
  }));
  if (allowDelete) {
    app.delete(`${pathname}/:id`, authenticated, writeAccess, asyncRoute(async (req, res) => {
      const record = await Model.findByIdAndDelete(req.params.id);
      if (!record) return res.status(404).json({ error: "Record not found." });
      res.sendStatus(204);
    }));
  }
}

app.get("/api/menu", asyncRoute(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = searchFilter(req.query, ["name", "description"]);
  filter.available = req.query.includeUnavailable === "true" ? { $in: [true, false] } : true;
  const [data, total] = await Promise.all([
    MenuItem.find(filter).sort({ category: 1, name: 1 }).skip(skip).limit(limit).lean(),
    MenuItem.countDocuments(filter)
  ]);
  res.json({ data, total, page, limit, pages: Math.ceil(total / limit) });
}));

registerResourceRoutes("/api/menu", MenuItem, {
  searchFields: ["name", "description"],
  sort: { category: 1, name: 1 },
  createFields: ["name", "category", "description", "imageUrl", "allergens", "price", "available", "stock"],
  updateFields: ["name", "category", "description", "imageUrl", "allergens", "price", "available", "stock"],
  registerRead: false
});
registerResourceRoutes("/api/orders", Order, {
  searchFields: ["orderNumber", "tableNumber", "customerName"],
  sort: { createdAt: -1 },
  readAccess: [authenticated, floorRoles],
  writeAccess: requireRoles("Owner", "Manager", "Head chef", "Sous chef", "Waiter", "Cashier"),
  updateFields: ["status", "paid", "paymentMethod"],
  allowDelete: false
});
registerResourceRoutes("/api/tables", Table, {
  searchFields: ["number", "area"],
  sort: { number: 1 },
  readAccess: [authenticated, floorRoles],
  writeAccess: requireRoles("Owner", "Manager", "Waiter"),
  createFields: ["number", "seats", "area", "status"],
  updateFields: ["seats", "area", "status"],
  prepareCreate: async (payload) => { payload.qrToken = crypto.randomUUID(); }
});
registerResourceRoutes("/api/reservations", Reservation, {
  searchFields: ["guestName", "phone", "email", "tableNumber"],
  sort: { date: 1, time: 1 },
  readAccess: [authenticated, floorRoles],
  writeAccess: requireRoles("Owner", "Manager", "Waiter"),
  updateFields: ["status", "tableNumber", "note"],
  allowDelete: false
});
registerResourceRoutes("/api/inventory", Inventory, {
  searchFields: ["name", "supplier"],
  sort: { name: 1 },
  readAccess: [authenticated, kitchenRoles],
  writeAccess: kitchenRoles,
  createFields: ["name", "unit", "quantity", "reorderAt", "supplier"],
  updateFields: ["name", "unit", "quantity", "reorderAt", "supplier"]
});
registerResourceRoutes("/api/staff", Staff, {
  searchFields: ["name", "email", "role", "department"],
  sort: { name: 1 },
  readAccess: [authenticated, ownerManager],
  writeAccess: ownerManager,
  updateFields: ["name", "role", "department", "active"]
});

app.post("/api/orders", asyncRoute(async (req, res) => {
  const body = req.body || {};
  const tableNumber = cleanText(body.tableNumber, "Table", 20, { required: true });
  const customerName = cleanText(body.customerName || "Guest", "Guest name", 80, { required: true });
  const customerEmail = cleanText(body.customerEmail, "Email", 254);
  if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) throw badRequest("Enter a valid email address.");
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 50) {
    throw badRequest("Choose between 1 and 50 order items.");
  }
  const table = await Table.findOne({ number: tableNumber }).lean();
  if (!table) throw badRequest("This table does not exist.");
  const items = body.items.map((item) => {
    if (!item || typeof item.menuItem !== "string" || !mongoose.isValidObjectId(item.menuItem) ||
      !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 30) {
      throw badRequest("Each order item needs a valid menu item and quantity between 1 and 30.");
    }
    return {
      menuItem: item.menuItem,
      quantity: item.quantity,
      note: cleanText(item.note, "Item note", 300)
    };
  });
  const menuItems = await MenuItem.find({ _id: { $in: items.map((item) => item.menuItem) }, available: true }).lean();
  const byId = new Map(menuItems.map((item) => [String(item._id), item]));
  const normalized = items.map((item) => {
    const dish = byId.get(item.menuItem);
    if (!dish) throw badRequest("The order contains a dish that is unavailable.");
    return { menuItem: dish._id, name: dish.name, quantity: item.quantity, unitPrice: dish.price, note: item.note };
  });
  const subtotal = normalized.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const taxRate = Number(process.env.TAX_RATE ?? 0.05);
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 1) throw new Error("TAX_RATE must be between 0 and 1.");
  const tax = Math.round(subtotal * taxRate);
  const order = await Order.create({
    orderNumber: `EG-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
    tableNumber,
    customerName,
    customerEmail: customerEmail || undefined,
    items: normalized,
    subtotal,
    tax,
    total: subtotal + tax,
    paymentMethod: "Pay at table",
    source: "QR order"
  });
  const emailNotifications = await notifyNewOrder(order);
  res.status(201).json({ ...order.toObject(), emailNotifications });
}));

app.post("/api/reservations", asyncRoute(async (req, res) => {
  const body = req.body || {};
  const guestName = cleanText(body.guestName, "Name", 80, { required: true });
  const phone = cleanText(body.phone, "Phone number", 40, { required: true });
  const email = cleanText(body.email, "Email", 254);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw badRequest("Enter a valid email address.");
  const dateInput = cleanText(body.date, "Date", 10, { required: true });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateInput) || Number.isNaN(Date.parse(`${dateInput}T00:00:00Z`))) {
    throw badRequest("Choose a valid reservation date.");
  }
  const date = new Date(`${dateInput}T00:00:00.000Z`);
  if (date.getTime() < new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z").getTime()) {
    throw badRequest("Reservation date cannot be in the past.");
  }
  const time = cleanText(body.time, "Time", 20, { required: true });
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw badRequest("Choose a valid reservation time.");
  const guests = Number(body.guests);
  if (!Number.isInteger(guests) || guests < 1 || guests > 20) throw badRequest("Party size must be from 1 to 20 guests.");
  const note = cleanText(body.note, "Note", 500);
  const reservation = await Reservation.create({
    guestName, phone, email: email || undefined, date, time, guests, note,
    status: "Awaiting"
  });
  const emailNotifications = await notifyReservation(reservation);
  res.status(201).json({ ...reservation.toObject(), emailNotifications });
}));

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDirectory),
  filename: (_req, file, callback) => {
    const extension = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" }[file.mimetype];
    callback(null, `${crypto.randomUUID()}${extension}`);
  }
});
const imageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(badRequest("Upload a JPG, PNG, or WebP image."));
    }
    callback(null, true);
  }
});
app.post("/api/uploads/menu-image", authenticated, ownerManager, imageUpload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Choose an image to upload." });
  res.status(201).json({ imageUrl: `/uploads/${req.file.filename}` });
});

app.get("/api/dashboard", authenticated, ownerManager, asyncRoute(async (_req, res) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const [ordersToday, revenue, paidOrders, activeOrders, menuCount, lowStock, occupiedTables, tableCount, recentOrders] = await Promise.all([
    Order.countDocuments({ createdAt: { $gte: start }, status: { $ne: "Cancelled" } }),
    Order.aggregate([
      { $match: { createdAt: { $gte: start }, status: { $ne: "Cancelled" }, paid: true } },
      { $group: { _id: null, total: { $sum: "$total" } } }
    ]),
    Order.countDocuments({ createdAt: { $gte: start }, status: { $ne: "Cancelled" }, paid: true }),
    Order.countDocuments({ status: { $in: ["New", "Preparing", "Ready"] } }),
    MenuItem.countDocuments({ available: true }),
    Inventory.countDocuments({ $expr: { $lte: ["$quantity", "$reorderAt"] } }),
    Table.countDocuments({ status: "Occupied" }),
    Table.countDocuments(),
    Order.find().sort({ createdAt: -1 }).limit(5).lean()
  ]);
  res.json({
    ordersToday,
    revenueToday: revenue[0]?.total || 0,
    paidOrders,
    activeOrders,
    menuCount,
    lowStock,
    occupiedTables,
    tableCount,
    recentOrders
  });
}));

app.use((err, _req, res, _next) => {
  const status = err.status || (err.name === "ValidationError" || err.name === "CastError" ? 400 : 500);
  if (status === 500) console.error("API request failed:", err.message);
  res.status(status).json({ error: status === 500 ? "Internal server error." : err.message });
});

const host = process.env.API_HOST || (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
mongoose.connect(mongoUri)
  .then(() => app.listen(port, host, () => console.log(`Restaurant API listening on http://${host}:${port}`)))
  .catch((error) => {
    console.error("Could not connect to MongoDB:", {
      name: error.name,
      code: error.code,
      syscall: error.syscall,
      hostname: error.hostname
    });
    process.exitCode = 1;
  });

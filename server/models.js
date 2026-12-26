const mongoose = require("mongoose");

const menuItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  category: { type: String, required: true, enum: ["Starters", "Mains", "Desserts", "Drinks"] },
  description: { type: String, default: "", maxlength: 500 },
  imageUrl: { type: String, default: "", maxlength: 250 },
  allergens: [{ type: String, trim: true, maxlength: 40 }],
  price: { type: Number, required: true, min: 0 },
  available: { type: Boolean, default: true },
  stock: { type: Number, default: 0 }
}, { timestamps: true });

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  tableNumber: { type: String, required: true },
  customerName: { type: String, default: "Guest" },
  customerEmail: { type: String, trim: true, lowercase: true },
  items: [{ menuItem: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem" }, name: String, quantity: { type: Number, min: 1 }, unitPrice: Number, note: String }],
  subtotal: { type: Number, required: true, min: 0 },
  tax: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["New", "Preparing", "Ready", "Served", "Cancelled"], default: "New" },
  paymentMethod: { type: String, enum: ["Card", "Cash", "Wallet", "Pay at table"], default: "Pay at table" },
  paid: { type: Boolean, default: false },
  source: { type: String, enum: ["QR order", "Waiter"], default: "QR order" }
}, { timestamps: true });

const tableSchema = new mongoose.Schema({
  number: { type: String, required: true, unique: true },
  seats: { type: Number, required: true, min: 1 },
  area: { type: String, required: true },
  status: { type: String, enum: ["Available", "Occupied", "Reserved"], default: "Available" },
  qrToken: { type: String, required: true, unique: true }
}, { timestamps: true });

const reservationSchema = new mongoose.Schema({
  guestName: { type: String, required: true, trim: true, maxlength: 80 },
  phone: { type: String, required: true, maxlength: 40 },
  email: { type: String, trim: true, lowercase: true },
  date: { type: Date, required: true },
  time: { type: String, required: true },
  guests: { type: Number, required: true, min: 1 },
  tableNumber: String,
  note: { type: String, maxlength: 500 },
  status: { type: String, enum: ["Awaiting", "Confirmed", "Seated", "Cancelled"], default: "Awaiting" }
}, { timestamps: true });

const inventorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  unit: { type: String, required: true },
  quantity: { type: Number, min: 0, default: 0 },
  reorderAt: { type: Number, min: 0, default: 0 },
  supplier: String
}, { timestamps: true });

const staffSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  role: { type: String, enum: ["Owner", "Manager", "Waiter", "Head chef", "Sous chef", "Cashier"], required: true },
  department: { type: String, enum: ["Management", "Floor", "Kitchen", "Service"], required: true },
  active: { type: Boolean, default: true },
  passwordHash: { type: String, select: false }
}, { timestamps: true });

module.exports = {
  MenuItem: mongoose.models.MenuItem || mongoose.model("MenuItem", menuItemSchema),
  Order: mongoose.models.Order || mongoose.model("Order", orderSchema),
  Table: mongoose.models.Table || mongoose.model("Table", tableSchema),
  Reservation: mongoose.models.Reservation || mongoose.model("Reservation", reservationSchema),
  Inventory: mongoose.models.Inventory || mongoose.model("Inventory", inventorySchema),
  Staff: mongoose.models.Staff || mongoose.model("Staff", staffSchema)
};

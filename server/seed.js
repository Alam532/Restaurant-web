const mongoose = require("mongoose");
require("dotenv").config({ path: require("node:path").resolve(__dirname, "../.env") });
const { MenuItem, Order, Table, Inventory, Staff } = require("./models");

const menu = [
  ["Smoky brisket bowl", "Mains", "Slow-cooked brisket, crispy rice and green chilli yoghurt.", 1850, true, 24],
  ["Burrata & heirloom", "Starters", "Creamy burrata, heirloom tomatoes and basil oil.", 1450, true, 18],
  ["Saffron butter prawns", "Mains", "Pan-seared prawns with saffron butter and toasted sourdough.", 2200, true, 16],
  ["Charred sourdough", "Starters", "House sourdough, whipped cultured butter.", 650, false, 0],
  ["Brown butter tart", "Desserts", "Warm brown butter tart with vanilla bean cream.", 950, true, 11],
  ["Garden herb lemonade", "Drinks", "Fresh lemon, garden herbs, a little sparkle.", 550, true, 30]
].map(([name, category, description, price, available, stock]) => ({ name, category, description, price, available, stock }));
const tables = Array.from({ length: 12 }, (_, i) => ({
  number: `T${String(i + 1).padStart(2, "0")}`,
  seats: [2, 2, 4, 4, 4, 2, 6, 4, 4, 2, 4, 6][i],
  area: i < 2 || i === 5 || i === 9 ? "Window" : i < 6 || i === 10 ? "Main dining" : "Patio",
  status: ["Available", "Occupied", "Occupied", "Occupied", "Reserved", "Available", "Available", "Occupied", "Available", "Reserved", "Occupied", "Available"][i],
  qrToken: `ember-table-${String(i + 1).padStart(2, "0")}`
}));
const inventory = [
  { name: "Sourdough bread", unit: "loaves", quantity: 2, reorderAt: 5, supplier: "Mira’s Bakery" },
  { name: "Grass-fed brisket", unit: "kg", quantity: 8, reorderAt: 4, supplier: "Karachi Farms" },
  { name: "Heirloom tomatoes", unit: "kg", quantity: 3, reorderAt: 4, supplier: "Sunday Market" },
  { name: "Heavy cream", unit: "litres", quantity: 12, reorderAt: 5, supplier: "Dairy Drop" },
  { name: "Fresh prawns", unit: "kg", quantity: 0, reorderAt: 2, supplier: "Coastal Catch" }
];
const staff = [
  { name: "Sana Ahmed", email: "sana@emberandgrain.pk", role: "Owner", department: "Management" },
  { name: "Bilal Raza", email: "bilal@emberandgrain.pk", role: "Waiter", department: "Floor" },
  { name: "Farah Khan", email: "farah@emberandgrain.pk", role: "Head chef", department: "Kitchen" },
  { name: "Usman Ali", email: "usman@emberandgrain.pk", role: "Waiter", department: "Floor" }
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ember_table");
  async function addMissing(Model, rows, key) {
    if (rows.length === 0) return;
    await Model.bulkWrite(rows.map((row) => ({
      updateOne: { filter: { [key]: row[key] }, update: { $setOnInsert: row }, upsert: true }
    })));
  }
  await Promise.all([
    addMissing(MenuItem, menu, "name"),
    addMissing(Table, tables, "number"),
    addMissing(Inventory, inventory, "name"),
    addMissing(Staff, staff, "email")
  ]);
  const menuItems = await MenuItem.find({ name: { $in: menu.map((item) => item.name) } }).lean();
  const dishes = new Map(menuItems.map((item) => [item.name, item]));
  const line = (name, quantity) => {
    const dish = dishes.get(name);
    return { menuItem: dish._id, name, quantity, unitPrice: dish.price };
  };
  const sampleOrders = [
    { orderNumber: "EG-2481", tableNumber: "T04", customerName: "Ayesha Khan", items: [line("Smoky brisket bowl", 2)], subtotal: 3700, tax: 185, total: 3885, status: "New", source: "QR order" },
    { orderNumber: "EG-2480", tableNumber: "T08", customerName: "Walk-in", items: [line("Burrata & heirloom", 1)], subtotal: 1450, tax: 73, total: 1523, status: "Ready", source: "Waiter" },
    { orderNumber: "EG-2479", tableNumber: "T02", customerName: "Hamza Ali", items: [line("Saffron butter prawns", 1), line("Garden herb lemonade", 2)], subtotal: 3300, tax: 165, total: 3465, status: "Served", source: "QR order" },
    { orderNumber: "EG-2478", tableNumber: "T11", customerName: "Sara Ahmed", items: [line("Brown butter tart", 2)], subtotal: 1900, tax: 95, total: 1995, status: "Preparing", source: "QR order" },
    { orderNumber: "EG-2477", tableNumber: "T03", customerName: "Walk-in", items: [line("Smoky brisket bowl", 1)], subtotal: 1850, tax: 93, total: 1943, status: "Served", source: "Waiter" }
  ];
  await addMissing(Order, sampleOrders, "orderNumber");
  console.log("Seeded local MongoDB with menu, orders, tables, inventory and staff.");
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Could not seed local MongoDB:", error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});

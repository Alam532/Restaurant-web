"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import Image from "next/image";

type Screen =
  | "Dashboard" | "Home" | "Table menu" | "Cart" | "Payment" | "Order tracking"
  | "Reservation" | "Login" | "Waiter tables" | "Kitchen display" | "Billing"
  | "Menu" | "Inventory" | "Tables & QR" | "Orders" | "Reservations" | "Staff" | "Reports";
type IconName = "grid" | "menu" | "box" | "table" | "receipt" | "calendar" | "users" | "chart" | "home" | "bag" | "chef" | "settings" | "search" | "bell" | "plus" | "arrow" | "clock" | "check" | "chevron" | "close" | "qr" | "download" | "filter" | "edit" | "more" | "spark" | "logout" | "leaf" | "flame";
type ApiMenuItem = { _id: string; name: string; category: string; description?: string; imageUrl?: string; allergens?: string[]; price: number; available: boolean; stock: number };
type ApiList<T> = { data: T[]; total: number; page: number; limit: number; pages: number };
type SessionUser = { id: string; name: string; email: string; role: "Owner" | "Manager" | "Waiter" | "Head chef" | "Sous chef" | "Cashier"; department: string };
type ApiOrder = {
  _id?: string;
  orderNumber: string;
  tableNumber: string;
  customerName: string;
  items: { name: string; quantity: number }[];
  total: number;
  status: string;
  source: string;
  createdAt?: string;
};
type ReservationForm = { guestName: string; phone: string; email: string; date: string; time: string; guests: number; note: string };
type MenuDish = { id: number; name: string; category: string; description: string; price: number; tag: string; image: string; imageUrl: string; allergens: string[]; color: string; stock: string };
type MenuForm = { name: string; category: string; description: string; price: number; imageUrl: string; allergens: string[]; available: boolean; stock: number };

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 9 5 9-5M3 16l9 5 9-5M3 8v8m18-8v8M12 13v8"/></>,
    table: <><rect x="3" y="4" width="18" height="10" rx="2"/><path d="M7 14v6m10-6v6M3 9h18"/></>,
    receipt: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6m-6 4h6"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87m-1-12.26a4 4 0 0 1 0 7.76"/></>,
    chart: <><path d="M4 19V5m0 14h17"/><path d="m7 15 4-4 3 2 6-7"/></>,
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1V10Z"/></>,
    bag: <><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></>,
    chef: <><path d="M7 10a4 4 0 1 1 7-2 4 4 0 1 1 5 5v8H5v-8a4 4 0 0 1 2-3Z"/><path d="M9 15h6"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.7-1.4-2.4L7.7 15a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.5-.9l.3-1.8H14l.3 1.8a8 8 0 0 1 1.5.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1-.1 1.8Z"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></>,
    plus: <><path d="M12 5v14m-7-7h14"/></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
    chevron: <><path d="m9 18 6-6-6-6"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z"/><path d="M14 14h3v3h-3zm5 0h2m-7 5v2m4-4v4h3"/></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M5 17v4h14v-4"/></>,
    filter: <><path d="M4 6h16M7 12h10m-7 6h4"/></>,
    edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/></>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></>,
    logout: <><path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></>,
    leaf: <><path d="M20 4c-9 0-15 3-15 10a6 6 0 0 0 6 6c7 0 10-7 9-16Z"/><path d="M5 20c2-5 6-8 11-11"/></>,
    flame: <><path d="M12 22c5 0 8-3.6 8-8 0-3-2-5-4-7 0 3-2 4-2 4 0-4-2-8-5-10 1 5-5 8-5 14a7 7 0 0 0 8 7Z"/><path d="M12 22c-2 0-3-1.5-3-3 0-2 2-3 3-5 1 2 3 3 3 5a3 3 0 0 1-3 3Z"/></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const initialMenu: MenuDish[] = [
  { id: 1, name: "Smoky brisket bowl", category: "Mains", description: "Slow-cooked brisket, crispy rice and green chilli yoghurt.", price: 1850, tag: "BESTSELLER", image: "🥩", imageUrl: "", allergens: [], color: "sand", stock: "In stock" },
  { id: 2, name: "Burrata & heirloom", category: "Starters", description: "Creamy burrata, heirloom tomatoes and basil oil.", price: 1450, tag: "VEGETARIAN", image: "🥗", imageUrl: "", allergens: [], color: "sage", stock: "In stock" },
  { id: 3, name: "Saffron butter prawns", category: "Mains", description: "Pan-seared prawns with saffron butter and toasted sourdough.", price: 2200, tag: "CHEF’S PICK", image: "🍤", imageUrl: "", allergens: ["shellfish", "dairy", "gluten"], color: "peach", stock: "In stock" },
  { id: 4, name: "Charred sourdough", category: "Starters", description: "House sourdough, whipped cultured butter.", price: 650, tag: "VEGETARIAN", image: "🥖", imageUrl: "", allergens: ["gluten", "dairy"], color: "rose", stock: "Sold out" },
  { id: 5, name: "Brown butter tart", category: "Desserts", description: "Warm brown butter tart with vanilla bean cream.", price: 950, tag: "HOUSE MADE", image: "🥧", imageUrl: "", allergens: ["gluten", "dairy", "eggs"], color: "lavender", stock: "In stock" },
  { id: 6, name: "Garden herb lemonade", category: "Drinks", description: "Fresh lemon, garden herbs, a little sparkle.", price: 550, tag: "FRESH", image: "🍋", imageUrl: "", allergens: [], color: "mint", stock: "In stock" }
];
const initialOrders = [
  { id: "#EG-2481", guest: "Ayesha Khan", table: "T04", items: "Smoky brisket bowl × 2", time: "2 min ago", total: 3700, status: "New", source: "QR order" },
  { id: "#EG-2480", guest: "Walk-in", table: "T08", items: "Burrata & heirloom × 1", time: "8 min ago", total: 1450, status: "Ready", source: "Waiter" },
  { id: "#EG-2479", guest: "Hamza Ali", table: "T02", items: "Prawns × 1, lemonade × 2", time: "12 min ago", total: 3300, status: "Served", source: "QR order" },
  { id: "#EG-2478", guest: "Sara Ahmed", table: "T11", items: "Brown butter tart × 2", time: "18 min ago", total: 1900, status: "Preparing", source: "QR order" },
  { id: "#EG-2477", guest: "Walk-in", table: "T03", items: "Brisket bowl × 1", time: "24 min ago", total: 1850, status: "Served", source: "Waiter" }
];
type OrderRecord = (typeof initialOrders)[number] & { databaseId?: string };
function toOrderRecord(order: ApiOrder): OrderRecord {
  const elapsed = order.createdAt ? Math.max(0, Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60000)) : 0;
  return {
    id: `#${order.orderNumber}`,
    guest: order.customerName,
    table: order.tableNumber,
    items: order.items.map((item) => `${item.name} × ${item.quantity}`).join(", "),
    time: elapsed < 1 ? "Just now" : `${elapsed} min ago`,
    total: order.total,
    status: order.status,
    source: order.source,
    databaseId: order._id
  };
}
const tables = [
  { id: "T01", seats: 2, status: "Available", area: "Window" }, { id: "T02", seats: 2, status: "Occupied", area: "Window" },
  { id: "T03", seats: 4, status: "Occupied", area: "Main dining" }, { id: "T04", seats: 4, status: "Occupied", area: "Main dining" },
  { id: "T05", seats: 4, status: "Reserved", area: "Main dining" }, { id: "T06", seats: 2, status: "Available", area: "Window" },
  { id: "T07", seats: 6, status: "Available", area: "Patio" }, { id: "T08", seats: 4, status: "Occupied", area: "Patio" },
  { id: "T09", seats: 4, status: "Available", area: "Patio" }, { id: "T10", seats: 2, status: "Reserved", area: "Window" },
  { id: "T11", seats: 4, status: "Occupied", area: "Main dining" }, { id: "T12", seats: 6, status: "Available", area: "Patio" }
];
const navAdmin: [Screen, IconName][] = [["Dashboard", "grid"], ["Menu", "menu"], ["Inventory", "box"], ["Tables & QR", "table"], ["Orders", "receipt"], ["Reservations", "calendar"], ["Staff", "users"], ["Reports", "chart"]];
const navOperations: [Screen, IconName][] = [["Waiter tables", "table"], ["Kitchen display", "chef"], ["Billing", "receipt"]];
const navGuest: [Screen, IconName][] = [["Home", "home"], ["Table menu", "bag"], ["Cart", "receipt"], ["Reservation", "calendar"]];
const currency = (amount: number) => `Rs ${amount.toLocaleString("en-PK")}`;
const TableContext = createContext("T04");

function Status({ children }: { children: string }) {
  const key = children.toLowerCase();
  return <span className={`status status-${key.replace(/\s+/g, "-")}`}><i />{children}</span>;
}

function App() {
  const [screen, setScreen] = useState<Screen>("Login");
  const [role, setRole] = useState<"admin" | "staff" | "guest">("guest");
  const [authUser, setAuthUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);
  const [menu, setMenu] = useState(initialMenu);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [category, setCategory] = useState("All dishes");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [modal, setModal] = useState("");
  const [editingMenuId, setEditingMenuId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState(1);
  const [paymentDone, setPaymentDone] = useState(false);
  const [databaseStatus, setDatabaseStatus] = useState<"checking" | "connected" | "offline">("checking");
  const [mongoMenuIds, setMongoMenuIds] = useState<Record<number, string>>({});
  const [tableNumber, setTableNumber] = useState("T04");
  const [guestName, setGuestName] = useState("Guest");
  const [guestEmail, setGuestEmail] = useState("");
  const [orderNotes, setOrderNotes] = useState<Record<number, string>>({});
  const [paymentMethod, setPaymentMethod] = useState("Pay at table");
  const [recentOrderNumber, setRecentOrderNumber] = useState("");

  useEffect(() => {
    let active = true;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
    async function initialize() {
      try {
        const requestOptions = { signal: AbortSignal.timeout(4500) };
        const [healthResponse, setupResponse, sessionResponse, menuResponse] = await Promise.all([
          fetch(`${apiUrl}/health`, requestOptions),
          fetch(`${apiUrl}/auth/setup`, requestOptions),
          fetch(`${apiUrl}/auth/me`, requestOptions),
          fetch(`${apiUrl}/menu?includeUnavailable=true`, requestOptions)
        ]);
        if (!healthResponse.ok) throw new Error("Local API is unavailable");
        if (!setupResponse.ok || !menuResponse.ok) throw new Error("Could not load restaurant setup and menu data");
        const setup = await setupResponse.json() as { setupRequired: boolean };
        const menuRows = (await menuResponse.json() as ApiList<ApiMenuItem>).data;
        if (!active) return;
        const ids: Record<number, string> = {};
        const existingMenu = new Map(menu.map((item) => [item.name, item]));
        setMenu(menuRows.map((row, index) => {
          const existing = existingMenu.get(row.name);
          const id = existing?.id || 1000 + index;
          ids[id] = row._id;
          return {
            id,
            name: row.name,
            category: row.category,
            description: row.description || "",
            price: row.price,
            tag: existing?.tag || "HOUSE FAVOURITE",
            image: existing?.image || "🍽️",
            imageUrl: row.imageUrl || "",
            allergens: row.allergens || existing?.allergens || [],
            color: existing?.color || "sand",
            stock: row.available ? "In stock" : "Sold out"
          };
        }));
        setMongoMenuIds(ids);
        setDatabaseStatus("connected");
        setSetupRequired(setup.setupRequired);
        if (sessionResponse.ok) {
          const session = await sessionResponse.json() as { user: SessionUser | null };
          if (active) {
            setAuthUser(session.user);
            if (session.user) {
              const manager = ["Owner", "Manager"].includes(session.user.role);
              setRole(manager ? "admin" : "staff");
              setScreen(manager ? "Dashboard" : session.user.role === "Waiter" ? "Waiter tables" : session.user.role === "Cashier" ? "Billing" : "Kitchen display");
            } else {
              setScreen("Home");
            }
          }
        } else if (active) {
          setScreen("Login");
        }
      } catch {
        if (active) {
          setDatabaseStatus("offline");
          setScreen("Login");
        }
      } finally {
        if (active) setAuthReady(true);
      }
    }
    void initialize();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authUser) {
      setOrders([]);
      return;
    }
    let active = true;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
    async function loadOrders() {
      const response = await fetch(`${apiUrl}/orders?limit=100`);
      if (response.status === 401) {
        setAuthUser(null);
        setScreen("Login");
        return;
      }
      if (!response.ok) throw new Error("Could not load orders.");
      const payload = await response.json() as ApiList<ApiOrder>;
      if (active) setOrders(payload.data.map(toOrderRecord));
    }
    void loadOrders().catch((error: unknown) => {
      if (active) announce(error instanceof Error ? error.message : "Could not load orders.");
    });
    return () => { active = false; };
  }, [authUser]);

  useEffect(() => {
    const table = new URLSearchParams(window.location.search).get("table")?.toUpperCase();
    if (table && /^T\d{2}$/.test(table)) setTableNumber(table);
  }, []);

  useEffect(() => {
    if (databaseStatus !== "connected" || !authUser) return;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
    const refreshOrders = async () => {
      try {
        const response = await fetch(`${apiUrl}/orders`, { signal: AbortSignal.timeout(4500) });
        if (response.status === 401) {
          setAuthUser(null);
          setScreen("Login");
          return;
        }
        if (!response.ok) throw new Error("Could not refresh local orders");
        const rows = await response.json() as ApiList<ApiOrder>;
        setOrders(rows.data.map(toOrderRecord));
      } catch {
        setDatabaseStatus("offline");
      }
    };
    const intervalId = window.setInterval(() => { void refreshOrders(); }, 5000);
    return () => window.clearInterval(intervalId);
  }, [databaseStatus, authUser]);

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotal = menu.reduce((sum, item) => sum + item.price * (cart[item.id] || 0), 0);
  const filteredMenu = useMemo(() => menu.filter((item) => (category === "All dishes" || item.category === category) && item.name.toLowerCase().includes(search.toLowerCase())), [menu, category, search]);
  const filteredOrders = useMemo(() => orders.filter((order) => `${order.id} ${order.guest} ${order.table} ${order.status}`.toLowerCase().includes(search.toLowerCase()) && (filter === "All" || order.status === filter)), [orders, search, filter]);

  function navigate(target: Screen, nextRole?: "admin" | "staff" | "guest") {
    const ownerScreens: Screen[] = ["Dashboard", "Menu", "Inventory", "Tables & QR", "Staff", "Reports"];
    if (ownerScreens.includes(target) && !authUser) {
      setScreen("Login");
      setRole("guest");
      announce("Sign in to access the restaurant workspace.");
      return;
    }
    if (ownerScreens.includes(target) && authUser && !["Owner", "Manager"].includes(authUser.role)) {
      announce("Your account does not have access to that workspace.");
      return;
    }
    if (target === "Kitchen display" && authUser && !["Owner", "Manager", "Head chef", "Sous chef"].includes(authUser.role)) {
      announce("Your account does not have kitchen access.");
      return;
    }
    if (target === "Waiter tables" && authUser && !["Owner", "Manager", "Waiter"].includes(authUser.role)) {
      announce("Your account does not have floor access.");
      return;
    }
    if (target === "Billing" && authUser && !["Owner", "Manager", "Cashier"].includes(authUser.role)) {
      announce("Your account does not have billing access.");
      return;
    }
    if (["Orders", "Reservations"].includes(target) && !authUser) {
      setScreen("Login");
      setRole("guest");
      announce("Sign in to access restaurant records.");
      return;
    }
    if (target === "Reservations" && authUser && !["Owner", "Manager", "Waiter"].includes(authUser.role)) {
      announce("Your account does not have reservation access.");
      return;
    }
    if (target === "Orders" && authUser && !["Owner", "Manager", "Waiter", "Head chef", "Sous chef"].includes(authUser.role)) {
      announce("Your account does not have order access.");
      return;
    }
    setScreen(target);
    if (target === "Login") setRole("guest");
    else if (nextRole === "guest" || !authUser) setRole("guest");
    else setRole(["Owner", "Manager"].includes(authUser.role) ? "admin" : "staff");
    setSearch("");
    setFilter("All");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function signIn(email: string, password: string) {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const payload = await response.json() as { user?: SessionUser; error?: string };
    if (!response.ok || !payload.user) throw new Error(payload.error || "Could not sign in.");
    setAuthUser(payload.user);
    const isManager = ["Owner", "Manager"].includes(payload.user.role);
    setRole(isManager ? "admin" : "staff");
    setScreen(isManager ? "Dashboard" : payload.user.role === "Waiter" ? "Waiter tables" : payload.user.role === "Cashier" ? "Billing" : "Kitchen display");
    setSetupRequired(false);
  }
  async function createFirstAccount(name: string, email: string, password: string) {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    });
    const payload = await response.json() as { user?: SessionUser; error?: string };
    if (!response.ok || !payload.user) throw new Error(payload.error || "Could not create the owner account.");
    setAuthUser(payload.user);
    setRole("admin");
    setScreen("Dashboard");
    setSetupRequired(false);
  }
  async function signOut() {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) {
      announce("Could not sign out. Please try again.");
      return;
    }
    setAuthUser(null);
    setRole("guest");
    setScreen("Login");
    setOrders([]);
  }
  function announce(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2800);
  }
  function addToCart(id: number, amount = 1) {
    setCart((current) => ({ ...current, [id]: Math.max(0, (current[id] || 0) + amount) }));
  }
  async function setOrderStatus(id: string, status: string) {
    const order = orders.find((item) => item.id === id);
    if (databaseStatus === "connected" && order?.databaseId) {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
        const response = await fetch(`${apiUrl}/orders/${order.databaseId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status })
        });
        if (!response.ok) throw new Error("Could not save this kitchen update.");
      } catch (error) {
        announce(error instanceof Error ? error.message : "Could not save this kitchen update.");
        return;
      }
    }
    setOrders((current) => current.map((order) => order.id === id ? { ...order, status } : order));
    announce(`Order ${id} marked ${status.toLowerCase()}`);
  }
  async function deleteMenuItem(id: number) {
    const databaseId = mongoMenuIds[id];
    const item = menu.find((dish) => dish.id === id);
    if (!databaseId || !item) {
      announce("This dish is not connected to the restaurant database.");
      return;
    }
    if (!window.confirm(`Remove "${item.name}" from the menu?`)) return;
    try {
      const response = await fetch(`/api/menu/${databaseId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not remove this dish.");
      setMenu((items) => items.filter((dish) => dish.id !== id));
      setCart((items) => {
        const next = { ...items };
        delete next[id];
        return next;
      });
      setMongoMenuIds((ids) => {
        const next = { ...ids };
        delete next[id];
        return next;
      });
      announce(`"${item.name}" removed from the menu.`);
    } catch (error) {
      announce(error instanceof Error ? error.message : "Could not remove this dish.");
    }
  }
  async function submitOrder() {
    if (databaseStatus !== "connected") {
      announce("Ordering is unavailable while the restaurant database is offline.");
      return;
    }
    const items = Object.entries(cart).filter(([, quantity]) => quantity > 0).map(([id, quantity]) => ({
      menuItem: mongoMenuIds[Number(id)],
      quantity,
      note: [orderNotes[0], orderNotes[Number(id)]].filter(Boolean).join("; ")
    }));
    if (items.some((item) => !item.menuItem)) {
      announce("A dish in your order is no longer available. Refresh the menu and try again.");
      return;
    }
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableNumber, items, customerName: guestName, customerEmail: guestEmail, paymentMethod })
      });
      const result = await response.json() as ApiOrder & { error?: string; emailNotifications?: { restaurant: { status: string }; guest: { status: string } } };
      if (!response.ok || !result.orderNumber) throw new Error(result.error || "Could not save the order.");
      setOrders((current) => [toOrderRecord(result), ...current]);
      setRecentOrderNumber(result.orderNumber);
      setPaymentDone(true);
      const emailStatus = result.emailNotifications?.restaurant.status === "sent" ? "Email notification sent to the restaurant." : "Order saved; restaurant email notification needs SMTP setup.";
      announce(`Order ${result.orderNumber} saved. ${emailStatus}`);
    } catch (error) {
      announce(error instanceof Error ? error.message : "Could not save the order.");
    }
  }
  async function submitReservation(values: ReservationForm) {
    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });
      const result = await response.json() as { error?: string; emailNotifications?: { restaurant: { status: string }; guest: { status: string } } };
      if (!response.ok) throw new Error(result.error || "Could not request the reservation.");
      const emailStatus = result.emailNotifications?.restaurant.status === "sent" ? "The restaurant has also been emailed." : "Email delivery is not configured yet.";
      announce(`Reservation request received. ${emailStatus}`);
    } catch (error) {
      announce(error instanceof Error ? error.message : "Could not request the reservation.");
    }
  }

  const titleCopy: Record<Screen, string> = {
    Dashboard: "Your restaurant, at a glance.", Home: "A little fire. A lot of heart.", "Table menu": "Good things, made to be shared.", Cart: "Your order, your way.",
    Payment: "A smooth finish to a good meal.", "Order tracking": "Your food is on its way.", Reservation: "Make a table yours.", Login: "Welcome back to Ember & Grain.",
    "Waiter tables": "The floor, at a glance.", "Kitchen display": "Good food is worth the wait.", Billing: "A clear bill. A lovely evening.",
    Menu: "Everything on the menu.", Inventory: "Know what’s in the kitchen.", "Tables & QR": "Every seat has a story.", Orders: "Every order, in good hands.",
    Reservations: "A seat saved just for you.", Staff: "The people behind the good stuff.", Reports: "See what’s cooking."
  };

  if (!authReady) {
    return <div className="auth-loading" role="status">Preparing your restaurant workspace…</div>;
  }

  return <TableContext.Provider value={tableNumber}><div className={`app-shell role-${role}`}>
    {screen === "Login" ? <LoginScreen setupRequired={setupRequired} onLogin={signIn} onRegister={createFirstAccount} onGuest={() => navigate("Home", "guest")} /> : <>
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate("Dashboard", "admin")}><span className="brand-mark"><Icon name="flame" size={20} /></span><span className="brand-word">ember<span>&grain</span><small>RESTAURANT OS</small></span></button>
        <div className="venue-switch"><span className="venue-avatar">E</span><span><b>Ember & Grain</b><small>Clifton, Karachi</small></span><span className="switch-chevron">⌄</span></div>
        <div className="nav-scroll">
          <div className="nav-label">WORKSPACE</div>
          {navAdmin.filter(([label]) => ["Owner", "Manager"].includes(authUser?.role || "") || ["Orders", "Reservations"].includes(label) && ["Waiter", "Head chef", "Sous chef"].includes(authUser?.role || "")).map(([label, icon]) => <button key={label} aria-label={label} className={`nav-item ${screen === label ? "active" : ""}`} onClick={() => navigate(label, "admin")}><Icon name={icon} /><span>{label}</span>{label === "Orders" && orders.filter((order) => ["New", "Preparing"].includes(order.status)).length > 0 && <em>{orders.filter((order) => ["New", "Preparing"].includes(order.status)).length}</em>}</button>)}
          <div className="nav-label nav-gap">OPERATIONS</div>
          {navOperations.filter(([label]) => label === "Kitchen display" ? ["Owner", "Manager", "Head chef", "Sous chef"].includes(authUser?.role || "") : label === "Waiter tables" ? ["Owner", "Manager", "Waiter"].includes(authUser?.role || "") : ["Owner", "Manager", "Cashier"].includes(authUser?.role || "")).map(([label, icon]) => <button key={label} aria-label={label} className={`nav-item ${screen === label ? "active" : ""}`} onClick={() => navigate(label, "staff")}><Icon name={icon} /><span>{label}</span>{label === "Kitchen display" && <i className="nav-dot" />}</button>)}
          <div className="nav-label nav-gap">GUEST EXPERIENCE</div>
          {navGuest.map(([label, icon]) => <button key={label} aria-label={label} className={`nav-item ${screen === label ? "active" : ""}`} onClick={() => navigate(label, "guest")}><Icon name={icon} /><span>{label}</span>{label === "Cart" && cartCount > 0 && <em>{cartCount}</em>}</button>)}
          <button aria-label="Order tracking" className="nav-item" onClick={() => navigate("Order tracking", "guest")}><Icon name="clock" /><span>Order tracking</span></button>
        </div>
        <div className="sidebar-bottom">
          <div className="help-card"><span className="help-spark"><Icon name="spark" size={15} /></span><b>Need a hand?</b><p>Our team is here when you need us.</p><button onClick={() => announce("Support: hello@emberandgrain.pk")}>Get support <Icon name="arrow" size={14} /></button></div>
          {authUser ? <button className="user-profile" onClick={() => void signOut()}><span className="profile-pic">{authUser.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span><span><b>{authUser.name}</b><small>{authUser.role} · Sign out</small></span><Icon name="logout" size={18} /></button> : <button className="user-profile" onClick={() => navigate("Login")}><span className="profile-pic">?</span><span><b>Team sign in</b><small>Restaurant workspace</small></span><Icon name="logout" size={18} /></button>}
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Ember & Grain</span><Icon name="chevron" size={14} /><b>{screen}</b></div>
          <div className="topbar-actions"><span className={`db-status ${databaseStatus}`}><i />{databaseStatus === "connected" ? "Restaurant database" : databaseStatus === "checking" ? "Checking database" : "Database unavailable"}</span><div className="open-status"><i /> Open now <span>·</span> Closes at 11 pm</div><button className="icon-btn search-shortcut" aria-label="Search" onClick={() => document.getElementById("global-search")?.focus()}><Icon name="search" /></button><button className="icon-btn notification-btn" aria-label="Notifications" onClick={() => announce("You’re all caught up.")}><Icon name="bell" /><i /></button><span className="top-avatar">{authUser?.name.slice(0, 1).toUpperCase() || "G"}</span></div>
        </header>
        <div className="page-content">
          {screen === "Dashboard" && <Dashboard onNavigate={navigate} orders={orders} menu={menu} search={search} setSearch={setSearch} />}
          {screen === "Home" && <HomeScreen onNavigate={navigate} />}
          {screen === "Table menu" && <MenuScreen menu={menu} category={category} setCategory={setCategory} search={search} setSearch={setSearch} cart={cart} onAdd={addToCart} cartTotal={cartTotal} count={cartCount} onNavigate={navigate} />}
          {screen === "Cart" && <CartScreen menu={menu} cart={cart} onAdd={addToCart} total={cartTotal} onNavigate={navigate} notes={orderNotes} onNoteChange={(id, note) => setOrderNotes((current) => ({ ...current, [id]: note }))} />}
          {screen === "Payment" && <PaymentScreen menu={menu} cart={cart} total={cartTotal} done={paymentDone} orderNumber={recentOrderNumber} onPay={submitOrder} onTrack={() => navigate("Order tracking", "guest")} guestName={guestName} guestEmail={guestEmail} onGuestNameChange={setGuestName} onGuestEmailChange={setGuestEmail} paymentMethod={paymentMethod} onPaymentMethodChange={setPaymentMethod} />}
          {screen === "Order tracking" && <TrackingScreen />}
          {screen === "Reservation" && <ReservationScreen onSubmit={submitReservation} />}
          {screen === "Waiter tables" && <FloorScreen onBill={() => navigate("Billing", "staff")} />}
          {screen === "Kitchen display" && <KitchenScreen orders={orders} onStatus={setOrderStatus} />}
          {screen === "Billing" && <BillingScreen />}
          {screen === "Menu" && <MenuAdmin menu={menu} search={search} setSearch={setSearch} onAdd={() => setModal("Add a dish")} onEdit={() => setModal("Edit dish")} onSoldOut={(id) => setMenu((items) => items.map((item) => item.id === id ? { ...item, stock: item.stock === "In stock" ? "Sold out" : "In stock" } : item))} onDelete={(id) => void deleteMenuItem(id)} />}
          {screen === "Inventory" && <InventoryScreen search={search} setSearch={setSearch} onAdd={() => setModal("Add ingredient")} />}
          {screen === "Tables & QR" && <TablesAdmin search={search} setSearch={setSearch} onAdd={() => setModal("Add a table")} onViewQr={(table) => setModal(`QR code · ${table}`)} />}
          {screen === "Orders" && <OrdersScreen orders={filteredOrders} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} page={page} setPage={setPage} />}
          {screen === "Reservations" && <ReservationsAdmin search={search} setSearch={setSearch} onAdd={() => setModal("New reservation")} />}
          {screen === "Staff" && <StaffScreen search={search} setSearch={setSearch} onAdd={() => setModal("Add team member")} />}
          {screen === "Reports" && <ReportsScreen />}
        </div>
        <footer className="app-footer"><span>© 2025 Ember & Grain</span><span><i className="online-dot" /> All systems operational</span><span>Made for good food, and the people who make it.</span></footer>
      </main>
    </>}
    {modal && <Modal title={modal} onClose={() => setModal("")} onSave={(message) => { setModal(""); announce(message || "Saved successfully."); }} />}
    {notice && <div className="toast"><span className="toast-check"><Icon name="check" size={15} /></span>{notice}</div>}
  </div></TableContext.Provider>;
}

function PageHeading({ eyebrow, title, description, action, onAction }: { eyebrow?: string; title: string; description: string; action?: string; onAction?: () => void }) {
  const tableNumber = useContext(TableContext);
  const dateLabel = new Intl.DateTimeFormat("en-PK", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()).toUpperCase();
  const headingEyebrow = (eyebrow || dateLabel).replace("TABLE 04", `TABLE ${tableNumber.slice(1)}`);
  return <div className="page-heading"><div><div className="eyebrow">{headingEyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action && <button className="btn btn-primary" onClick={onAction}><Icon name="plus" size={16} />{action}</button>}</div>;
}
function Dashboard({ onNavigate, orders, menu, search, setSearch }: { onNavigate: (screen: Screen, role?: "admin" | "staff" | "guest") => void; orders: typeof initialOrders; menu: typeof initialMenu; search: string; setSearch: (value: string) => void }) {
  const matchingOrders = orders.filter((order) =>
    `${order.id} ${order.guest} ${order.table} ${order.items} ${order.status}`.toLowerCase().includes(search.toLowerCase())
  );
  return <>
    <PageHeading title="Good afternoon, Sana ☀️" description="Here’s what’s happening at your restaurant today." action="New order" onAction={() => onNavigate("Table menu", "guest")} />
    <div className="dashboard-search-row"><label className="search-field"><Icon name="search" size={16}/><input id="global-search" aria-label="Search recent orders" placeholder="Search recent orders..." value={search} onChange={(event) => setSearch(event.target.value)}/></label></div>
    <div className="stats-grid">
      <StatCard label="Today’s sales" value="Rs 84,250" change="+12.8%" hint="vs. yesterday" icon="chart" tone="orange" chart="sales" />
      <StatCard label="Orders today" value="48" change="+8.2%" hint="vs. yesterday" icon="receipt" tone="green" chart="orders" />
      <StatCard label="Average order" value="Rs 1,755" change="+4.3%" hint="vs. last week" icon="bag" tone="purple" chart="average" />
      <StatCard label="Tables occupied" value="9 / 12" change="75%" hint="3 tables available" icon="table" tone="amber" chart="tables" />
    </div>
    <div className="dashboard-grid">
      <section className="panel sales-panel">
        <div className="panel-heading"><div><h2>Sales overview</h2><p>A little more than last week. Lovely.</p></div><button className="select-control">This week <span>⌄</span></button></div>
        <div className="sales-total"><strong>Rs 4,82,650</strong><span className="change-pill">↗ 18.4%</span><small>vs. last week</small></div>
        <div className="chart-area"><div className="chart-y-labels"><span>1.2L</span><span>90k</span><span>60k</span><span>30k</span><span>0</span></div><div className="chart-main"><div className="chart-gridlines"><i/><i/><i/><i/><i/></div><svg className="sales-chart" viewBox="0 0 660 170" preserveAspectRatio="none" aria-label="Sales trend chart"><defs><linearGradient id="salesFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#d9601a" stopOpacity=".18"/><stop offset="100%" stopColor="#d9601a" stopOpacity="0"/></linearGradient></defs><path d="M0 130 C35 120 52 136 86 110 S141 95 170 110 S224 74 260 88 S309 100 344 62 S390 76 430 59 S485 80 516 43 S570 57 602 32 S633 47 660 15 L660 170 L0 170Z" fill="url(#salesFill)"/><path d="M0 130 C35 120 52 136 86 110 S141 95 170 110 S224 74 260 88 S309 100 344 62 S390 76 430 59 S485 80 516 43 S570 57 602 32 S633 47 660 15" fill="none" stroke="#d9601a" strokeWidth="3" strokeLinecap="round"/></svg><div className="chart-days"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></div></div>
      </section>
      <section className="panel activity-panel">
        <div className="panel-heading"><div><h2>Live activity <span className="live-tag"><i/> LIVE</span></h2><p>What’s happening right now.</p></div><button className="icon-quiet"><Icon name="more" /></button></div>
        <div className="activity-list">
          <Activity icon="bag" color="orange" title="New QR order received" detail="Table 04 · Ayesha Khan" time="2m" />
          <Activity icon="check" color="green" title="Order marked ready" detail="Table 08 · #EG-2480" time="8m" />
          <Activity icon="calendar" color="purple" title="Reservation confirmed" detail="7:30 pm · 4 guests" time="14m" />
          <Activity icon="box" color="amber" title="Low stock alert" detail="Sourdough bread · 2 portions" time="21m" />
          <Activity icon="receipt" color="blue" title="Payment received" detail="Table 02 · Rs 3,300" time="32m" />
        </div><button className="text-link" onClick={() => onNavigate("Orders")}>View all activity <Icon name="arrow" size={14}/></button>
      </section>
    </div>
    <div className="dashboard-bottom">
      <section className="panel recent-orders">
        <div className="panel-heading"><div><h2>Recent orders</h2><p>The latest from your dining room.</p></div><button className="text-link" onClick={() => onNavigate("Orders")}>See all <Icon name="arrow" size={14}/></button></div>
        <div className="table-scroll"><table><thead><tr><th>ORDER</th><th>GUEST / TABLE</th><th>ITEM</th><th>STATUS</th><th>TOTAL</th></tr></thead><tbody>{matchingOrders.length ? matchingOrders.slice(0, 4).map((order) => <tr key={order.id}><td className="order-id">{order.id}</td><td><b>{order.guest}</b><small>{order.table}</small></td><td className="item-cell">{order.items}</td><td><Status>{order.status}</Status></td><td className="money-cell">{currency(order.total)}</td></tr>) : <tr><td className="dashboard-empty" colSpan={5}>No recent orders match your search.</td></tr>}</tbody></table></div>
      </section>
      <section className="panel popular-panel">
        <div className="panel-heading"><div><h2>Guest favourites</h2><p>Most loved this week.</p></div><span className="fire-icon"><Icon name="flame" size={17}/></span></div>
        <div className="popular-list">{menu.slice(0, 4).map((item, index) => <div className="popular-item" key={item.id}><span className={`food-thumb ${item.color}`}>{item.image}</span><div className="popular-info"><b>{item.name}</b><small>{[124, 98, 76, 62][index]} orders this week</small></div><span className="popular-price">{currency(item.price)}</span></div>)}</div>
      </section>
    </div>
  </>;
}
function StatCard({ label, value, change, hint, icon, tone, chart }: { label: string; value: string; change: string; hint: string; icon: IconName; tone: string; chart: string }) {
  const spark: Record<string, string> = { sales: "M0 29 C15 28 16 14 29 19S42 10 54 15 68 2 80 7", orders: "M0 27 C13 17 20 24 31 12S46 21 55 10 68 15 80 3", average: "M0 23 C13 27 17 10 30 14S42 7 53 16 67 5 80 8", tables: "M0 25 C12 20 19 24 28 18S42 21 50 14 64 18 80 7" };
  return <div className="stat-card"><div className="stat-top"><span className={`stat-icon ${tone}`}><Icon name={icon} size={17}/></span><span className="stat-label">{label}</span><button className="icon-quiet"><Icon name="more" size={17}/></button></div><div className="stat-value">{value}</div><div className="stat-bottom"><span className="change-pill">{change}</span><small>{hint}</small><svg className={`sparkline ${tone}`} viewBox="0 0 80 32"><path d={spark[chart]}/></svg></div></div>;
}
function Activity({ icon, color, title, detail, time }: { icon: IconName; color: string; title: string; detail: string; time: string }) {
  return <div className="activity-row"><span className={`activity-icon ${color}`}><Icon name={icon} size={15}/></span><div className="activity-copy"><b>{title}</b><small>{detail}</small></div><time>{time}</time></div>;
}
function HomeScreen({ onNavigate }: { onNavigate: (screen: Screen, role?: "admin" | "staff" | "guest") => void }) {
  return <div className="guest-home"><header className="guest-site-header"><div className="guest-brand"><span className="brand-mark"><Icon name="flame" size={20}/></span><span className="brand-word">ember<span>&grain</span></span></div><button className="btn btn-outline" onClick={() => onNavigate("Login")}>Staff sign in <Icon name="arrow" size={14}/></button></header><div className="guest-hero"><div className="hero-copy"><span className="hero-kicker"><Icon name="spark" size={14}/> GOOD FOOD, GATHERED</span><h1>A little fire.<br/>A lot of <em>heart.</em></h1><p>Season-led plates, slow afternoons, and the kind of dinner that turns into a story.</p><button className="btn btn-light" onClick={() => onNavigate("Table menu", "guest")}>Explore our menu <Icon name="arrow" size={16}/></button><span className="hero-note">OPEN TODAY · 12 PM — 11 PM</span></div><div className="hero-food-scene"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><span className="hero-plate">🥘</span><span className="hero-leaf leaf-one">✳</span><span className="hero-leaf leaf-two">✳</span><div className="hero-caption"><span>01 / 03</span><b>From our fire to your table</b></div></div></div>
    <div className="guest-section-head"><div><span className="eyebrow">A FEW HOUSE FAVOURITES</span><h2>Worth coming back for.</h2></div><button className="text-link" onClick={() => onNavigate("Table menu", "guest")}>See the full menu <Icon name="arrow" size={15}/></button></div>
    <div className="featured-grid">{initialMenu.slice(0, 3).map((dish) => <div className="featured-card" key={dish.id}><div className={`featured-image ${dish.color}`}><span>{dish.image}</span><i>{dish.tag}</i></div><div className="featured-info"><div><h3>{dish.name}</h3><span>{dish.category} · Made fresh to order</span></div><b>{currency(dish.price)}</b></div></div>)}</div>
    <section className="qr-how"><div className="qr-how-copy"><span className="eyebrow">YOUR TABLE, YOUR PACE</span><h2>Good evenings,<br/><em>made easier.</em></h2><p>Scan the QR code at your table, find something lovely, and order whenever you’re ready. No waiting. No rush.</p><button className="text-link" onClick={() => onNavigate("Table menu", "guest")}>See how it works <Icon name="arrow" size={15}/></button></div><div className="qr-steps"><div><span>01</span><b>Scan & settle in</b><small>Find your table’s unique QR on the menu stand.</small></div><div><span>02</span><b>Pick your favourites</b><small>Explore our seasonal menu and make it your own.</small></div><div><span>03</span><b>We’ll take it from here</b><small>Follow your order from the kitchen to your table.</small></div></div></section>
    <div className="home-reservation"><div><span className="eyebrow">SOME THINGS ARE BETTER SHARED</span><h2>We’ll save you a seat.</h2></div><button className="btn btn-primary" onClick={() => onNavigate("Reservation", "guest")}>Book a table <Icon name="arrow" size={16}/></button></div>
  </div>;
}
function MenuScreen({ menu, category, setCategory, search, setSearch, cart, onAdd, cartTotal, count, onNavigate }: { menu: typeof initialMenu; category: string; setCategory: (v: string) => void; search: string; setSearch: (v: string) => void; cart: Record<number, number>; onAdd: (id: number, amount?: number) => void; cartTotal: number; count: number; onNavigate: (screen: Screen, role?: "admin" | "staff" | "guest") => void }) {
  const categories = ["All dishes", "Starters", "Mains", "Desserts", "Drinks"];
  return <><PageHeading eyebrow="TABLE 04 · YOUR EVENING STARTS HERE" title="Good things, made to be shared." description="Season-led plates, made with care. Take your time looking."/><div className="menu-toolbar"><div className="category-tabs">{categories.map((item) => <button key={item} className={category === item ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div><label className="search-field"><Icon name="search" size={16}/><input aria-label="Search menu" placeholder="Find something lovely..." value={search} onChange={(e) => setSearch(e.target.value)}/><kbd>⌘ K</kbd></label></div><div className="menu-page-layout"><div className="menu-grid">{menu.filter((item) => (category === "All dishes" || item.category === category) && item.name.toLowerCase().includes(search.toLowerCase())).map((item) => <div className={`dish-card ${item.stock === "Sold out" ? "sold-dish" : ""}`} key={item.id}><div className={`dish-art ${item.color}`}><span>{item.image}</span>{item.stock === "Sold out" ? <i className="sold-badge">SOLD OUT</i> : <i className="dish-tag">{item.tag}</i>}</div><div className="dish-details"><div className="dish-category">{item.category}</div><h3>{item.name}</h3><p>Thoughtfully sourced, made fresh, and best enjoyed together.</p><div className="dish-bottom"><b>{currency(item.price)}</b>{item.stock === "Sold out" ? <button className="add-btn disabled" disabled>Sold out</button> : (cart[item.id] || 0) > 0 ? <div className="quantity-control"><button onClick={() => onAdd(item.id, -1)} aria-label="Remove one">−</button><span>{cart[item.id]}</span><button onClick={() => onAdd(item.id)} aria-label="Add one">+</button></div> : <button className="add-btn" onClick={() => onAdd(item.id)}>Add <Icon name="plus" size={14}/></button>}</div></div></div>)}</div><aside className="cart-mini"><div className="cart-mini-head"><span className="cart-mini-icon"><Icon name="bag" size={17}/></span><div><b>Your table order</b><small>Table 04 · Dine in</small></div><span className="count-bubble">{count}</span></div>{count === 0 ? <div className="cart-empty"><span>🍽️</span><b>A lovely meal starts here.</b><p>Add a dish when something catches your eye.</p></div> : <div className="mini-items">{menu.filter((item) => cart[item.id]).map((item) => <div key={item.id}><span>{item.name} <i>× {cart[item.id]}</i></span><b>{currency(item.price * cart[item.id])}</b></div>)}</div>}<div className="cart-mini-total"><span>Subtotal</span><b>{currency(cartTotal)}</b></div><div className="cart-mini-total muted-total"><span>Tax & service</span><span>Calculated at checkout</span></div><button className="btn btn-primary full-btn" disabled={!count} onClick={() => onNavigate("Cart", "guest")}>Review order <Icon name="arrow" size={15}/></button><small className="cart-reassurance"><Icon name="check" size={12}/> No payment until you’re ready</small></aside></div></>;
}
function CartScreen({ menu, cart, onAdd, total, onNavigate, notes, onNoteChange }: {
  menu: typeof initialMenu;
  cart: Record<number, number>;
  onAdd: (id: number, amount?: number) => void;
  total: number;
  onNavigate: (screen: Screen, role?: "admin" | "staff" | "guest") => void;
  notes: Record<number, string>;
  onNoteChange: (id: number, note: string) => void;
}) {
  const tableNumber = useContext(TableContext);
  const items = menu.filter((item) => cart[item.id]);
  const tax = Math.round(total * 0.05);
  return <>
    <PageHeading eyebrow={`TABLE ${tableNumber.slice(1)} · DINE IN`} title="Your order, your way." description="A little something for the table. Make it just right." />
    <div className="checkout-layout">
      <section className="panel checkout-items">
        <div className="panel-heading"><div><h2>Your picks <span className="subtle-count">({items.reduce((sum, item) => sum + cart[item.id], 0)} items)</span></h2><p>Every dish is made fresh when you order.</p></div><button className="text-link" onClick={() => onNavigate("Table menu", "guest")}>← Back to menu</button></div>
        {items.length ? items.map((item) => <div className="checkout-item" key={item.id}>
          <span className={`food-thumb large ${item.color}`}>{item.imageUrl ? <img src={item.imageUrl} alt={item.name} /> : item.image}</span>
          <div className="checkout-item-copy"><b>{item.name}</b><small>{item.category} · Kindly prepared for you</small><label className="item-note">＋ Add a note for the kitchen<input maxLength={300} value={notes[item.id] || ""} onChange={(event) => onNoteChange(item.id, event.target.value)} placeholder="e.g. sauce on the side" /></label></div>
          <div className="checkout-item-right"><b>{currency(item.price * cart[item.id])}</b><div className="quantity-control"><button onClick={() => onAdd(item.id, -1)} aria-label={`Remove one ${item.name}`}>−</button><span>{cart[item.id]}</span><button onClick={() => onAdd(item.id)} aria-label={`Add one ${item.name}`}>+</button></div></div>
        </div>) : <div className="empty-checkout"><span>🧺</span><b>Your basket is taking a breather.</b><button className="text-link" onClick={() => onNavigate("Table menu", "guest")}>Browse the menu <Icon name="arrow" size={14}/></button></div>}
        <div className="kitchen-note"><Icon name="leaf" size={17}/><div><b>Allergies or a note for the kitchen?</b><textarea maxLength={300} value={notes[0] || ""} onChange={(event) => onNoteChange(0, event.target.value)} placeholder="Please let us know about allergies or special requests." /></div></div>
      </section>
      <aside className="panel summary-card"><div className="panel-heading"><div><h2>Order summary</h2><p>A clear view, before the good bit.</p></div></div><div className="summary-row"><span>Subtotal</span><b>{currency(total)}</b></div><div className="summary-row"><span>Tax</span><b>{currency(tax)}</b></div><div className="summary-row"><span>Table</span><b>{tableNumber} · Dine in</b></div><div className="summary-total"><span>Total</span><b>{currency(total + tax)}</b></div><button className="btn btn-primary full-btn" disabled={!items.length} onClick={() => onNavigate("Payment", "guest")}>Continue to checkout <Icon name="arrow" size={15}/></button><div className="secure-note"><Icon name="check" size={14}/> No card details are collected in this preview.</div></aside>
    </div>
  </>;
}
function PaymentScreen({ menu, cart, total, done, orderNumber, onPay, onTrack, guestName, guestEmail, onGuestNameChange, onGuestEmailChange, paymentMethod, onPaymentMethodChange }: {
  menu: typeof initialMenu;
  cart: Record<number, number>;
  total: number;
  done: boolean;
  orderNumber: string;
  onPay: () => void;
  onTrack: () => void;
  guestName: string;
  guestEmail: string;
  onGuestNameChange: (value: string) => void;
  onGuestEmailChange: (value: string) => void;
  paymentMethod: string;
  onPaymentMethodChange: (value: string) => void;
}) {
  const tableNumber = useContext(TableContext);
  const tax = Math.round(total * 0.05);
  return <>
    <PageHeading eyebrow={`TABLE ${tableNumber.slice(1)} · CHECKOUT`} title={done ? "Your order is on its way." : "A smooth finish to a good meal."} description={done ? "Your order has been saved and sent to the kitchen." : "Choose how you would like to settle the bill. No payment is processed online."} />
    {done ? <section className="panel payment-success"><span className="success-mark"><Icon name="check" size={30}/></span><span className="eyebrow">ORDER RECEIVED</span><h2>Thank you, we’ve got it.</h2><p>Order <b>{orderNumber || "received"}</b> is now with the kitchen. Please pay at the restaurant.</p><button className="btn btn-primary" onClick={onTrack}>Follow your order <Icon name="arrow" size={16}/></button></section> :
      <div className="checkout-layout payment-layout">
        <section className="panel payment-form"><div className="panel-heading"><div><h2>Guest details</h2><p>We’ll use your email for an order confirmation.</p></div><span className="secure-chip">NO ONLINE CHARGE</span></div>
          <label className="form-label">YOUR NAME<input autoComplete="name" maxLength={80} value={guestName} onChange={(event) => onGuestNameChange(event.target.value)} /></label>
          <label className="form-label">EMAIL FOR ORDER UPDATES<input autoComplete="email" type="email" maxLength={254} value={guestEmail} onChange={(event) => onGuestEmailChange(event.target.value)} placeholder="you@example.com" /></label>
          <div className="form-label">HOW WOULD YOU LIKE TO PAY?</div>
          <div className="payment-methods">{[["Pay at table", "💵", "Cash or card at the restaurant"], ["Card", "💳", "Preview only; no charge is processed"], ["Wallet", "📱", "Preview only; no charge is processed"]].map(([method, icon, detail]) =>
            <button type="button" key={method} className={`payment-method ${paymentMethod === method ? "selected" : ""}`} onClick={() => onPaymentMethodChange(method)}><span className="radio-dot"/><span>{icon}</span><b>{method}</b><small>{detail}</small></button>
          )}</div>
          <button className="btn btn-primary full-btn" onClick={onPay}>Place order · {currency(total + tax)} <Icon name="arrow" size={15}/></button>
          <p className="mock-caption">Payment is not processed here. Your order is sent to the restaurant; settle the bill with staff.</p>
        </section>
        <aside className="panel summary-card"><div className="panel-heading"><div><h2>Your order</h2><p>Table {tableNumber} · Dine in</p></div></div>{menu.filter((item) => cart[item.id]).map((item) => <div className="summary-row" key={item.id}><span>{item.name} <small>× {cart[item.id]}</small></span><b>{currency(item.price * cart[item.id])}</b></div>)}<div className="summary-row"><span>Subtotal</span><b>{currency(total)}</b></div><div className="summary-row"><span>Tax</span><b>{currency(tax)}</b></div><div className="summary-total"><span>Total</span><b>{currency(total + tax)}</b></div></aside>
      </div>
    }
  </>;
}
function TrackingScreen() {
  return <><PageHeading eyebrow="ORDER #EG-2482 · TABLE 04" title="Your food is on its way." description="We’ll keep you in the loop. Sit back, and enjoy the company."/><div className="tracking-layout"><section className="panel tracking-panel"><div className="tracking-head"><span className="tracking-illustration">🍲</span><div><span className="live-tag"><i/> IN THE KITCHEN</span><h2>Being made with care.</h2><p>Our kitchen is putting the finishing touches on your order.</p></div><span className="eta-chip"><Icon name="clock" size={15}/> About 18 min</span></div><div className="progress-track"><div className="progress-line"><span/><span/><span/><span/></div><div className="progress-steps"><div className="complete"><i><Icon name="check" size={13}/></i><b>Placed</b><small>12:42 pm</small></div><div className="current"><i><Icon name="chef" size={13}/></i><b>Preparing</b><small>Just now</small></div><div><i/><b>Ready</b><small>Up next</small></div><div><i/><b>Served</b><small>At your table</small></div></div></div><div className="tracking-help"><span>✨</span><p><b>Something to add?</b><br/>Just ask one of our team. We’re happy to help.</p><button className="text-link">Call your waiter <Icon name="arrow" size={14}/></button></div></section><section className="panel tracking-order"><h2>At your table</h2><p>Table 04 · Dine in</p><div className="tracking-order-items"><div><span>🥩</span><b>Smoky brisket bowl</b><small>× 2</small></div><div><span>🍋</span><b>Garden herb lemonade</b><small>× 1</small></div></div><div className="summary-row"><span>Order total</span><b>Rs 4,515</b></div></section></div></>;
}
function ReservationScreen({ onSubmit }: { onSubmit: (values: ReservationForm) => Promise<void> }) {
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const date = new Date();
  date.setDate(date.getDate() + 2);
  const defaultDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const [reservationDate, setReservationDate] = useState(defaultDate);
  const [time, setTime] = useState("19:30");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await onSubmit({ guestName: name, phone, email, date: reservationDate, time, guests, note });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not request a table.");
    } finally {
      setSubmitting(false);
    }
  }

  return <>
    <PageHeading eyebrow="A TABLE WITH YOUR NAME ON IT" title="Make a table yours." description="A quiet dinner for two, a birthday worth celebrating — we’d love to have you."/>
    <div className="reservation-layout">
      <form className="panel reservation-form" onSubmit={(event) => void submit(event)}>
        <div className="panel-heading"><div><h2>Plan your visit</h2><p>Your request is sent to our team to confirm.</p></div><span className="reservation-icon">✳</span></div>
        <div className="form-row"><label className="form-label">YOUR NAME<input autoComplete="name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Sana Ahmed"/></label><label className="form-label">PHONE NUMBER<input autoComplete="tel" type="tel" required maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+92 300 1234567"/></label></div>
        <label className="form-label">EMAIL FOR CONFIRMATION<input autoComplete="email" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com"/></label>
        <div className="form-row"><label className="form-label">DATE<input type="date" required min={new Date().toISOString().slice(0, 10)} value={reservationDate} onChange={(event) => setReservationDate(event.target.value)}/></label><label className="form-label">TIME<select value={time} onChange={(event) => setTime(event.target.value)}><option value="18:00">6:00 PM</option><option value="18:30">6:30 PM</option><option value="19:00">7:00 PM</option><option value="19:30">7:30 PM</option><option value="20:00">8:00 PM</option><option value="20:30">8:30 PM</option></select></label></div>
        <label className="form-label">HOW MANY GUESTS?<div className="guest-counter"><button type="button" aria-label="Remove a guest" onClick={() => setGuests((count) => Math.max(1, count - 1))}>−</button><b>{guests} {guests === 1 ? "guest" : "guests"}</b><button type="button" aria-label="Add a guest" onClick={() => setGuests((count) => Math.min(20, count + 1))}>+</button></div></label>
        <div className="availability-note"><span><Icon name="clock" size={15}/></span><p><b>We’ll check availability for you.</b><small>Your booking is not confirmed until the team replies.</small></p></div>
        <label className="form-label">ANYTHING WE SHOULD KNOW?<textarea maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="A birthday? Dietary needs? We'll do our best."/></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary full-btn" disabled={submitting}>{submitting ? "Sending request…" : "Request a table"} <Icon name="arrow" size={15}/></button><small className="reservation-fine">We’ll email you a request receipt and follow up to confirm availability.</small>
      </form>
      <aside className="reservation-aside"><span className="eyebrow">A NOTE FROM OUR TABLE</span><h2>Every good evening starts with a seat.</h2><p>We keep a few tables for walk-ins. But if you have a special evening in mind, booking ahead helps us make it yours.</p><div className="reservation-feature"><span>✦</span><div><b>Come as you are</b><small>Relaxed, warm, and always welcoming.</small></div></div><div className="reservation-feature"><span>✦</span><div><b>Something to celebrate?</b><small>Tell us — we love being part of it.</small></div></div><div className="reservation-address"><Icon name="table" size={16}/><span>12-C, Seaview Avenue<br/>Clifton, Karachi · +92 21 3586 0192</span></div></aside>
    </div>
  </>;
}
function FloorScreen({ onBill }: { onBill: () => void }) {
  const [area, setArea] = useState("All areas");
  const filtered = tables.filter((t) => area === "All areas" || t.area === area);
  return <><PageHeading eyebrow="FLOOR MANAGEMENT · EVENING SERVICE" title="The floor, at a glance." description="12 tables · 9 covers seated · 3 tables ready for guests" action="Seat a guest" onAction={() => {}}/><div className="floor-toolbar"><div className="category-tabs">{["All areas", "Window", "Main dining", "Patio"].map((item) => <button className={area === item ? "selected" : ""} key={item} onClick={() => setArea(item)}>{item}</button>)}</div><div className="floor-legend"><span><i className="legend-available"/> Available</span><span><i className="legend-occupied"/> Occupied</span><span><i className="legend-reserved"/> Reserved</span></div></div><div className="floor-grid">{filtered.map((table) => <div key={table.id} className={`floor-table ${table.status.toLowerCase()}`}><div className="floor-table-top"><span><Icon name="table" size={17}/>{table.id}</span><button className="icon-quiet"><Icon name="more" size={16}/></button></div><div className="table-shape"><i/><i/><i/><i/><span>{table.seats}</span></div><div className="floor-table-bottom"><Status>{table.status}</Status><small>{table.status === "Occupied" ? "Since 7:18 pm" : table.status === "Reserved" ? "7:30 pm · 4 guests" : `${table.seats} seats · ${table.area}`}</small></div>{table.status === "Occupied" && <button className="table-action" onClick={onBill}>View table <Icon name="arrow" size={13}/></button>}</div>)}</div></>;
}
function KitchenScreen({ orders, onStatus }: { orders: typeof initialOrders; onStatus: (id: string, status: string) => void }) {
  const active = orders.filter((o) => o.status !== "Served");
  const columns = [{ title: "New orders", status: "New", orders: active.filter((o) => o.status === "New") }, { title: "Preparing", status: "Preparing", orders: active.filter((o) => o.status === "Preparing") }, { title: "Ready to serve", status: "Ready", orders: active.filter((o) => o.status === "Ready") }];
  return <div className="kitchen-screen"><div className="kitchen-header"><div><span className="kitchen-eyebrow"><i/> KITCHEN DISPLAY · LIVE</span><h1>Good food is worth the wait.</h1><p>Evening service · Tuesday, 22 October</p></div><div className="kitchen-header-right"><span><b>{active.length.toString().padStart(2, "0")}</b> active orders</span><span className="kitchen-clock">7:24 <small>PM</small></span></div></div><div className="kitchen-columns">{columns.map((col) => <section className="kitchen-column" key={col.title}><div className="kitchen-column-head"><h2>{col.title}</h2><span>{col.orders.length}</span></div>{col.orders.length ? col.orders.map((order) => <article className="kitchen-ticket" key={order.id}><div className="ticket-top"><div><b>{order.table}</b><span>{order.id}</span></div><span className={`ticket-timer ${order.status === "New" ? "urgent" : ""}`}><Icon name="clock" size={13}/> 04:32</span></div><div className="ticket-dish"><b>{order.items.split(" ×")[0]}</b><span>× 2</span></div><div className="ticket-note">No special requests</div><div className="ticket-bottom"><span>{order.source} · {order.time}</span><button onClick={() => onStatus(order.id, order.status === "New" ? "Preparing" : "Ready")}>{order.status === "New" ? "Start cooking" : "Mark ready"} <Icon name="arrow" size={13}/></button></div></article>) : <div className="kitchen-empty"><span>✨</span><b>All clear, for now.</b><small>New orders will land right here.</small></div>}</section>)}</div><div className="kitchen-foot"><Icon name="spark" size={15}/> Orders appear here the moment a guest places them.</div></div>;
}
function BillingScreen() {
  return <><PageHeading eyebrow="TABLE 08 · BILLING" title="A clear bill. A lovely evening." description="Everything at the table, all in one place." action="Print bill" onAction={() => window.print()}/><div className="billing-layout"><section className="panel billing-card"><div className="bill-header"><div className="brand-mark small"><Icon name="flame" size={16}/></div><div><b>EMBER & GRAIN</b><small>Clifton, Karachi</small></div><span className="bill-number">BILL #EG-2477</span></div><div className="bill-meta"><span>Table <b>08</b></span><span>Opened <b>7:02 pm</b></span><span>Server <b>Bilal R.</b></span></div><table className="bill-table"><thead><tr><th>ITEM</th><th>QTY</th><th>PRICE</th><th>AMOUNT</th></tr></thead><tbody><tr><td>Smoky brisket bowl</td><td>2</td><td>Rs 1,850</td><td>Rs 3,700</td></tr><tr><td>Garden herb lemonade</td><td>2</td><td>Rs 550</td><td>Rs 1,100</td></tr><tr><td>Brown butter tart</td><td>1</td><td>Rs 950</td><td>Rs 950</td></tr></tbody></table><div className="bill-totals"><div><span>Subtotal</span><b>Rs 5,750</b></div><div><span>Sales tax (5%)</span><b>Rs 288</b></div><div className="bill-grand"><span>Total due</span><b>Rs 6,038</b></div></div></section><section className="panel billing-pay"><div className="panel-heading"><div><h2>Settle the bill</h2><p>Choose how your guest would like to pay.</p></div></div><div className="pay-method-options"><button className="selected"><span>💳</span><b>Card</b><i>✓</i></button><button><span>💵</span><b>Cash</b><i>✓</i></button><button><span>📱</span><b>Wallet</b><i>✓</i></button></div><label className="form-label">TIP (OPTIONAL)<div className="tip-options"><button>5%</button><button className="selected">10%</button><button>15%</button><button>Custom</button></div></label><div className="payment-due"><span>Amount due</span><b>Rs 6,038</b></div><button className="btn btn-primary full-btn" onClick={() => alert("Payment recorded — thank you!")}>Collect payment <Icon name="check" size={15}/></button><button className="text-link split-bill">Split bill between guests <Icon name="arrow" size={14}/></button></section></div></>;
}
function MenuAdmin({ menu, search, setSearch, onAdd, onEdit, onSoldOut, onDelete }: {
  menu: typeof initialMenu;
  search: string;
  setSearch: (s: string) => void;
  onAdd: () => void;
  onEdit: (id: number) => void;
  onSoldOut: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const visible = menu.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()));
  return <>
    <PageHeading eyebrow={`YOUR OFFERING · ${menu.length} DISHES`} title="Everything on the menu." description="Update dish details, photos, pricing and availability." action="Add a dish" onAction={onAdd}/>
    <div className="panel data-panel"><DataToolbar search={search} setSearch={setSearch} placeholder="Search dishes..." filters={["All categories", "Starters", "Mains", "Desserts"]}/><div className="table-scroll"><table><thead><tr><th>DISH</th><th>CATEGORY</th><th>PRICE</th><th>AVAILABILITY</th><th></th></tr></thead><tbody>{visible.map((item) => <tr key={item.id}>
      <td><div className="table-product"><span className={`food-thumb ${item.color}`}>{item.imageUrl ? <Image unoptimized src={item.imageUrl} alt={item.name} width={56} height={56}/> : item.image}</span><span><b>{item.name}</b><small>{item.description || item.tag.toLowerCase()}</small></span></div></td>
      <td>{item.category}</td><td className="money-cell">{currency(item.price)}</td>
      <td><button className="availability-toggle" onClick={() => onSoldOut(item.id)} aria-label={`Set ${item.name} ${item.stock === "In stock" ? "sold out" : "in stock"}`}><Status>{item.stock}</Status></button></td>
      <td><button className="icon-quiet" onClick={() => onEdit(item.id)} aria-label={`Edit ${item.name}`}><Icon name="edit" size={16}/></button><button className="icon-quiet" onClick={() => onDelete(item.id)} aria-label={`Delete ${item.name}`}><Icon name="close" size={16}/></button></td>
    </tr>)}</tbody></table></div><TablePagination shown={visible.length}/></div>
  </>;
}
function InventoryScreen({ search, setSearch, onAdd }: { search: string; setSearch: (s: string) => void; onAdd: () => void }) {
  const stock = [{ name: "Sourdough bread", detail: "Bakery · Loaf", amount: "2 loaves", min: "5 loaves", status: "Low stock", icon: "🥖" }, { name: "Grass-fed brisket", detail: "Meat · Fresh", amount: "8 kg", min: "4 kg", status: "In stock", icon: "🥩" }, { name: "Heirloom tomatoes", detail: "Produce · Fresh", amount: "3 kg", min: "4 kg", status: "Low stock", icon: "🍅" }, { name: "Heavy cream", detail: "Dairy · Chilled", amount: "12 L", min: "5 L", status: "In stock", icon: "🥛" }, { name: "Fresh prawns", detail: "Seafood · Chilled", amount: "0 kg", min: "2 kg", status: "Out of stock", icon: "🍤" }];
  const filtered = stock.filter((x) => x.name.toLowerCase().includes(search.toLowerCase()));
  return <><PageHeading eyebrow="KITCHEN STOCK · LAST UPDATED 7 MIN AGO" title="Know what’s in the kitchen." description="A little ahead is a lot better than running out." action="Add ingredient" onAction={onAdd}/><div className="inventory-summary"><div className="panel inventory-stat"><span className="inventory-icon low">!</span><div><b>2 items</b><small>Need a little love</small></div><span className="inventory-alert">LOW STOCK</span></div><div className="panel inventory-stat"><span className="inventory-icon good"><Icon name="check" size={15}/></span><div><b>18 items</b><small>Looking good</small></div><span className="status status-in-stock"><i/> HEALTHY</span></div><div className="panel inventory-stat"><span className="inventory-icon out"><Icon name="close" size={14}/></span><div><b>1 item</b><small>Needs reordering</small></div><span className="status status-out-of-stock"><i/> OUT</span></div></div><div className="panel data-panel"><DataToolbar search={search} setSearch={setSearch} placeholder="Search ingredients..." filters={["All stock", "Low stock", "Out of stock"]}/><div className="table-scroll"><table><thead><tr><th>INGREDIENT</th><th>ON HAND</th><th>REORDER AT</th><th>STATUS</th><th>LAST UPDATED</th><th></th></tr></thead><tbody>{filtered.map((item) => <tr key={item.name}><td><div className="table-product"><span className="food-thumb sand">{item.icon}</span><span><b>{item.name}</b><small>{item.detail}</small></span></div></td><td><b>{item.amount}</b></td><td>{item.min}</td><td><Status>{item.status}</Status></td><td>Today, 6:42 pm</td><td><button className="icon-quiet" aria-label="Edit stock"><Icon name="edit" size={16}/></button></td></tr>)}</tbody></table></div><TablePagination shown={filtered.length}/></div></>;
}
function TablesAdmin({ search, setSearch, onAdd, onViewQr }: { search: string; setSearch: (value: string) => void; onAdd: () => void; onViewQr: (table: string) => void }) {
  const visibleTables = tables.filter((table) =>
    `${table.id} ${table.area} ${table.seats} ${table.status}`.toLowerCase().includes(search.toLowerCase())
  );
  return <>
    <PageHeading eyebrow="12 TABLES · 3 DINING AREAS" title="Every seat has a story." description="Manage your floor plan, table availability and QR codes." action="Add a table" onAction={onAdd}/>
    <div className="table-kpis">
      <div className="panel"><span><i className="legend-available"/> AVAILABLE</span><b>5</b><small>Ready for guests</small></div>
      <div className="panel"><span><i className="legend-occupied"/> OCCUPIED</span><b>5</b><small>Currently dining</small></div>
      <div className="panel"><span><i className="legend-reserved"/> RESERVED</span><b>2</b><small>Coming up tonight</small></div>
    </div>
    <div className="panel table-admin-panel">
      <div className="panel-heading"><div><h2>Your tables</h2><p>Open a table’s QR code or make an update.</p></div></div>
      <div className="table-admin-search"><label className="search-field"><Icon name="search" size={16}/><input id="global-search" aria-label="Search tables" placeholder="Search tables..." value={search} onChange={(event) => setSearch(event.target.value)}/></label><button className="select-control">All areas <span>⌄</span></button></div>
      <div className="table-admin-grid">{visibleTables.length ? visibleTables.map((table) => <div className="table-admin-card" key={table.id}>
        <div className="table-admin-top"><b>{table.id}</b><button className="icon-quiet" aria-label={`More options for ${table.id}`}><Icon name="more" size={15}/></button></div>
        <span className={`mini-table-illustration ${table.status.toLowerCase()}`}><Icon name="table" size={23}/></span>
        <div className="table-admin-info"><Status>{table.status}</Status><small>{table.area} · {table.seats} seats</small></div>
        <button className="qr-link" onClick={() => onViewQr(table.id)}><Icon name="qr" size={13}/> View QR</button>
      </div>) : <div className="table-admin-empty">No tables match your search.</div>}</div>
    </div>
  </>;
}
function OrdersScreen({ orders, search, setSearch, filter, setFilter, page, setPage }: { orders: typeof initialOrders; search: string; setSearch: (s: string) => void; filter: string; setFilter: (s: string) => void; page: number; setPage: (p: number) => void }) {
  return <><PageHeading eyebrow="48 ORDERS TODAY · 8 NEED ATTENTION" title="Every order, in good hands." description="A clear view of every guest’s meal, from hello to thank you." action="Create order" onAction={() => {}}/><div className="orders-kpis"><span><b>48</b> All orders</span><span><b>8</b> Preparing</span><span><b>3</b> Ready to serve</span><span><b>Rs 84,250</b> Sales today</span></div><div className="panel data-panel"><DataToolbar search={search} setSearch={setSearch} placeholder="Search orders, guests or tables..." filters={["All", "Preparing", "Ready", "Served"]} filter={filter} setFilter={setFilter}/><div className="table-scroll"><table><thead><tr><th>ORDER</th><th>GUEST</th><th>TABLE</th><th>ITEMS</th><th>TIME</th><th>STATUS</th><th>TOTAL</th><th></th></tr></thead><tbody>{orders.slice((page - 1) * 5, page * 5).map((order) => <tr key={order.id}><td className="order-id">{order.id}<small>{order.source}</small></td><td><b>{order.guest}</b></td><td>{order.table}</td><td className="item-cell">{order.items}</td><td>{order.time}</td><td><Status>{order.status}</Status></td><td className="money-cell">{currency(order.total)}</td><td><button className="icon-quiet"><Icon name="more" size={16}/></button></td></tr>)}</tbody></table></div><TablePagination shown={orders.length} page={page} setPage={setPage}/></div></>;
}
function ReservationsAdmin({ search, setSearch, onAdd }: { search: string; setSearch: (s: string) => void; onAdd: () => void }) {
  const data = [["7:00 pm", "Ayesha Khan", "4 guests", "Window · T02", "Confirmed"], ["7:30 pm", "Omar Farooq", "2 guests", "Main dining · T04", "Seated"], ["8:00 pm", "Mariam Siddiqui", "6 guests", "Patio · T07", "Confirmed"], ["8:30 pm", "Daniyal Shah", "3 guests", "Main dining · T11", "Awaiting"], ["9:00 pm", "Noor Malik", "2 guests", "Window · T01", "Confirmed"]];
  const visible = data.filter((x) => x.join(" ").toLowerCase().includes(search.toLowerCase()));
  return <><PageHeading eyebrow="TONIGHT · 14 RESERVATIONS" title="A seat saved just for you." description="A thoughtful welcome begins before your guests arrive." action="New reservation" onAction={onAdd}/><div className="reservation-kpis"><div className="panel"><small>TONIGHT’S GUESTS</small><b>42</b><span>Across 14 bookings</span></div><div className="panel"><small>UP NEXT</small><b>7:00 <em>pm</em></b><span>Ayesha Khan · 4 guests</span></div><div className="panel"><small>TABLES TO PREPARE</small><b>3</b><span>Arriving in the next hour</span></div></div><div className="panel data-panel"><div className="panel-heading"><div><h2>Tonight’s reservations</h2><p>Friday, 24 October 2025</p></div><button className="select-control">Tonight <span>⌄</span></button></div><DataToolbar search={search} setSearch={setSearch} placeholder="Search guest or table..." filters={["All statuses", "Confirmed", "Awaiting"]}/><div className="table-scroll"><table><thead><tr><th>TIME</th><th>GUEST</th><th>PARTY SIZE</th><th>TABLE</th><th>STATUS</th><th></th></tr></thead><tbody>{visible.map((r) => <tr key={r[1]}><td><b>{r[0]}</b></td><td><b>{r[1]}</b><small>+92 300 555 0123</small></td><td>{r[2]}</td><td>{r[3]}</td><td><Status>{r[4]}</Status></td><td><button className="icon-quiet"><Icon name="more" size={16}/></button></td></tr>)}</tbody></table></div><TablePagination shown={visible.length}/></div></>;
}
function StaffScreen({ search, setSearch, onAdd }: { search: string; setSearch: (s: string) => void; onAdd: () => void }) {
  const people = [["SA", "Sana Ahmed", "Owner", "Management", "On shift", "Since 11:30 am"], ["BR", "Bilal Raza", "Head waiter", "Floor", "On shift", "Since 12:00 pm"], ["FK", "Farah Khan", "Head chef", "Kitchen", "On shift", "Since 10:00 am"], ["UA", "Usman Ali", "Waiter", "Floor", "On shift", "Since 4:00 pm"], ["ZM", "Zoya Malik", "Sous chef", "Kitchen", "Off shift", "Last seen 3:15 pm"]];
  const visible = people.filter((p) => p[1].toLowerCase().includes(search.toLowerCase()));
  return <><PageHeading eyebrow="TEAM · 8 MEMBERS" title="The people behind the good stuff." description="Good service starts with a team that feels taken care of." action="Add team member" onAction={onAdd}/><div className="staff-highlight"><div className="staff-halo">✳</div><div><b>4 teammates on shift</b><p>Your evening crew is in and ready for service.</p></div><button className="text-link">View shift schedule <Icon name="arrow" size={14}/></button></div><div className="panel data-panel"><DataToolbar search={search} setSearch={setSearch} placeholder="Find a teammate..." filters={["All roles", "Floor", "Kitchen"]}/><div className="table-scroll"><table><thead><tr><th>TEAMMATE</th><th>ROLE</th><th>DEPARTMENT</th><th>STATUS</th><th>SHIFT</th><th></th></tr></thead><tbody>{visible.map((p) => <tr key={p[1]}><td><div className="staff-cell"><span className="staff-avatar">{p[0]}</span><b>{p[1]}</b></div></td><td>{p[2]}</td><td>{p[3]}</td><td><Status>{p[4]}</Status></td><td>{p[5]}</td><td><button className="icon-quiet"><Icon name="more" size={16}/></button></td></tr>)}</tbody></table></div><TablePagination shown={visible.length}/></div></>;
}
function ReportsScreen() {
  return <><PageHeading eyebrow="YOUR NUMBERS, WITH A LITTLE CONTEXT" title="See what’s cooking." description="A clearer picture of the week, without the spreadsheets." action="Export report" onAction={() => window.print()}/><div className="report-filters"><button className="select-control">This week · Oct 20–26 <span>⌄</span></button><button className="select-control">All channels <span>⌄</span></button><button className="btn btn-outline"><Icon name="download" size={15}/> Download CSV</button></div><div className="report-metrics"><StatCard label="Gross sales" value="Rs 4,82,650" change="+18.4%" hint="vs. last week" icon="chart" tone="orange" chart="sales"/><StatCard label="Orders completed" value="286" change="+11.2%" hint="vs. last week" icon="receipt" tone="green" chart="orders"/><StatCard label="Avg. order value" value="Rs 1,688" change="+6.8%" hint="vs. last week" icon="bag" tone="purple" chart="average"/><StatCard label="Guest return rate" value="32.4%" change="+3.1%" hint="vs. last week" icon="users" tone="amber" chart="tables"/></div><div className="dashboard-grid reports-grid"><section className="panel sales-panel"><div className="panel-heading"><div><h2>Revenue by day</h2><p>There’s a little weekend magic.</p></div></div><div className="report-bars">{[["Mon","62"],["Tue","78"],["Wed","53"],["Thu","82"],["Fri","94"],["Sat","100"],["Sun","68"]].map(([day, h]) => <div key={day}><span style={{ height: `${h}%` }}/><small>{day}</small></div>)}</div></section><section className="panel"><div className="panel-heading"><div><h2>Top performing dishes</h2><p>By orders this week.</p></div></div>{initialMenu.slice(0, 4).map((dish, i) => <div className="report-dish" key={dish.id}><b>{String(i + 1).padStart(2, "0")}</b><span>{dish.name}<small>{[124, 98, 76, 62][i]} orders</small></span><strong>{currency(dish.price * [124, 98, 76, 62][i])}</strong></div>)}</section></div></>;
}
function DataToolbar({ search, setSearch, placeholder, filters, filter, setFilter }: { search: string; setSearch: (s: string) => void; placeholder: string; filters: string[]; filter?: string; setFilter?: (s: string) => void }) {
  return <div className="data-toolbar"><label className="search-field"><Icon name="search" size={16}/><input id="global-search" placeholder={placeholder} value={search} onChange={(e) => setSearch(e.target.value)}/></label><div className="toolbar-right"><button className="select-control"><Icon name="filter" size={15}/>{filter || filters[0]} <span>⌄</span></button><button className="btn btn-outline export-btn" onClick={() => window.print()}><Icon name="download" size={15}/> Export</button></div>{setFilter && <div className="filter-menu">{filters.map((f) => <button key={f} className={filter === f ? "chosen" : ""} onClick={() => setFilter(f)}>{f}</button>)}</div>}</div>;
}
function TablePagination({ shown, page = 1, setPage }: { shown: number; page?: number; setPage?: (p: number) => void }) {
  return <div className="table-pagination"><span>Showing <b>1–{shown}</b> of <b>{shown}</b> results</span><div><button disabled={page <= 1} onClick={() => setPage?.(page - 1)}>←</button><button className="current-page">1</button><button onClick={() => setPage?.(page + 1)}>2</button><button onClick={() => setPage?.(page + 1)}>3</button><span>…</span><button onClick={() => setPage?.(page + 1)}>→</button></div></div>;
}
function LoginScreen({ setupRequired, onLogin, onRegister, onGuest }: {
  setupRequired: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
  onGuest: () => void;
}) {
  const [creating, setCreating] = useState(setupRequired);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { setCreating(setupRequired); }, [setupRequired]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (creating) await onRegister(name, email, password);
      else await onLogin(email, password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not complete sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return <div className="login-screen"><div className="login-art"><div className="login-art-logo"><span className="brand-mark"><Icon name="flame" size={20}/></span><span className="brand-word">ember<span>&grain</span></span></div><div className="login-quote"><span className="eyebrow">MADE FOR GOOD FOOD</span><h1>Good things<br/>happen around<br/><em>the table.</em></h1><p>A calmer way to run the place you love.</p></div><div className="login-art-foot">RESTAURANT OS · MADE WITH CARE</div></div><div className="login-form-side"><form className="login-form" onSubmit={(event) => void submit(event)}><span className="eyebrow">{creating ? "FIRST-TIME SETUP" : "YOUR PLACE IS READY"}</span><h2>{creating ? "Create your owner account." : "Welcome back."}</h2><p>{creating ? "Set up the restaurant owner account to protect your workspace." : "Sign in to pick up where you left off."}</p>{creating && <label className="form-label">FULL NAME<input autoComplete="name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Sana Ahmed"/></label>}<label className="form-label">EMAIL ADDRESS<input autoComplete="email" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@restaurant.com"/></label><label className="form-label">PASSWORD<input autoComplete={creating ? "new-password" : "current-password"} type="password" required minLength={creating ? 10 : 1} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={creating ? "10+ characters with letters, number & symbol" : "Enter your password"}/></label>{creating && <small className="login-demo">Use at least 10 characters with upper- and lowercase letters, a number, and a symbol.</small>}{error && <p className="form-error" role="alert">{error}</p>}<button className="btn btn-primary full-btn" type="submit" disabled={submitting}>{submitting ? "Please wait…" : creating ? "Create owner account" : "Sign in to your workspace"} <Icon name="arrow" size={15}/></button>{!setupRequired && <button className="login-toggle" type="button" onClick={() => { setCreating((value) => !value); setError(""); }}>{creating ? "Already have an account? Sign in" : "Need to set up the first owner account?"}</button>}<div className="login-divider">GUEST ACCESS</div><button className="btn btn-outline full-btn" type="button" onClick={onGuest}>Browse the restaurant <Icon name="arrow" size={15}/></button></form><div className="login-footer">© 2026 Ember & Grain · Clifton, Karachi</div></div></div>;
}
function Modal({ title, onClose, onSave }: { title: string; onClose: () => void; onSave: (message?: string) => void }) {
  const qrTable = title.startsWith("QR code · ") ? title.slice("QR code · ".length) : null;
  const qrUrl = qrTable ? `${window.location.origin}/?table=${encodeURIComponent(qrTable)}` : "";
  function copyQrLink() {
    if (!navigator.clipboard) {
      window.prompt("Copy this table ordering link", qrUrl);
      return;
    }
    void navigator.clipboard.writeText(qrUrl).then(
      () => onSave("Table QR link copied to clipboard."),
      () => { window.prompt("Copy this table ordering link", qrUrl); onClose(); }
    );
  }
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div className="modal-card"><div className="modal-head"><div><span className="eyebrow">EMBER & GRAIN · WORKSPACE</span><h2>{title}</h2></div><button className="icon-btn" onClick={onClose} aria-label="Close dialog"><Icon name="close"/></button></div>{qrTable ? <div className="qr-preview"><QRCodeSVG value={qrUrl} size={180} level="M" includeMargin/><b>Scan to start a table order</b><code>{qrUrl}</code><small>Use the restaurant’s local network address when printing QR cards for guests.</small></div> : <><label className="form-label">NAME<input placeholder="Give it a name"/></label><div className="form-row"><label className="form-label">CATEGORY<select defaultValue=""><option value="" disabled>Choose one</option><option>Starters</option><option>Mains</option><option>Desserts</option><option>Drinks</option></select></label><label className="form-label">PRICE (PKR)<input type="number" placeholder="0"/></label></div><label className="form-label">A FEW DETAILS<textarea placeholder="Add a little more context..."/></label></>}<div className="modal-actions"><button className="btn btn-outline" onClick={onClose}>{qrTable ? "Close" : "Cancel"}</button>{qrTable ? <button className="btn btn-primary" onClick={copyQrLink}>Copy ordering link <Icon name="qr" size={15}/></button> : <button className="btn btn-primary" onClick={() => onSave()}>Save changes <Icon name="check" size={15}/></button>}</div></div></div>;
}

export default App;

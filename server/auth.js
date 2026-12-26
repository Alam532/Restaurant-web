const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Staff } = require("./models");

const SESSION_COOKIE = "ember_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8;
const sessionSecret = process.env.SESSION_SECRET ||
  (process.env.NODE_ENV === "production" ? "" : "local-development-only-change-before-deploy");
const departments = {
  Owner: "Management",
  Manager: "Management",
  Waiter: "Floor",
  "Head chef": "Kitchen",
  "Sous chef": "Kitchen",
  Cashier: "Service"
};
const roles = Object.keys(departments);

function getToken(req) {
  const cookie = (req.headers.cookie || "").split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  if (!cookie) return "";
  try {
    return decodeURIComponent(cookie.slice(SESSION_COOKIE.length + 1));
  } catch {
    return "";
  }
}

async function getSessionUser(req) {
  const token = getToken(req);
  if (!token || !sessionSecret) return null;
  let claims;
  try {
    claims = jwt.verify(token, sessionSecret, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  const staff = await Staff.findOne({ _id: claims.sub, active: true }).lean();
  if (!staff) return null;
  return {
    id: String(staff._id),
    name: staff.name,
    email: staff.email,
    role: staff.role,
    department: staff.department
  };
}

function authenticate(asyncRoute) {
  return asyncRoute(async (req, res, next) => {
    const user = await getSessionUser(req);
    if (!user) return res.status(401).json({ error: "Please sign in to continue." });
    req.authUser = user;
    next();
  });
}

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.authUser || !allowedRoles.includes(req.authUser.role)) {
      return res.status(403).json({ error: "You do not have permission to perform this action." });
    }
    next();
  };
}

function setSessionCookie(res, staff) {
  if (!sessionSecret) throw new Error("SESSION_SECRET must be configured before production sign-in.");
  const token = jwt.sign({ sub: String(staff._id) }, sessionSecret, {
    algorithm: "HS256",
    expiresIn: SESSION_TTL_SECONDS
  });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS * 1000
  });
}

function registerAuthRoutes(app, asyncRoute) {
  app.get("/api/auth/setup", asyncRoute(async (_req, res) => {
    const accountCount = await Staff.countDocuments({ passwordHash: { $exists: true, $ne: "" } });
    res.json({ setupRequired: accountCount === 0 });
  }));

  app.post("/api/auth/register", asyncRoute(async (req, res) => {
    const { name, email, password } = req.body || {};
    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
      return res.status(400).json({ error: "Name must be between 2 and 80 characters." });
    }
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
      return res.status(400).json({ error: "Enter a valid email address." });
    }
    if (typeof password !== "string" || password.length < 10 || password.length > 128 ||
      !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      return res.status(400).json({ error: "Password must be 10–128 characters and include upper- and lowercase letters, a number, and a symbol." });
    }

    const accountCount = await Staff.countDocuments({ passwordHash: { $exists: true, $ne: "" } });
    const isInitialSetup = accountCount === 0;
    const currentUser = isInitialSetup ? null : await getSessionUser(req);
    if (!isInitialSetup && !currentUser) {
      return res.status(403).json({ error: "Only an owner or manager can create staff accounts." });
    }

    const requestedRole = isInitialSetup ? "Owner" : (req.body.role || "Waiter");
    if (!roles.includes(requestedRole)) return res.status(400).json({ error: "Choose a valid staff role." });
    if (currentUser && !["Owner", "Manager"].includes(currentUser.role)) {
      return res.status(403).json({ error: "Only an owner or manager can create staff accounts." });
    }
    if (currentUser?.role === "Manager" && ["Owner", "Manager"].includes(requestedRole)) {
      return res.status(403).json({ error: "Managers cannot create owner or manager accounts." });
    }

    const existing = await Staff.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (existing?.passwordHash) return res.status(409).json({ error: "An account with this email already exists." });

    const passwordHash = await bcrypt.hash(password, 12);
    const staff = existing
      ? await Staff.findByIdAndUpdate(existing._id, {
        name: name.trim(),
        email: normalizedEmail,
        role: requestedRole,
        department: departments[requestedRole],
        passwordHash,
        active: true
      }, { new: true, runValidators: true }).select("+passwordHash")
      : await Staff.create({
        name: name.trim(),
        email: normalizedEmail,
        role: requestedRole,
        department: departments[requestedRole],
        passwordHash
      });

    if (isInitialSetup) setSessionCookie(res, staff);
    res.status(201).json({
      user: { id: String(staff._id), name: staff.name, email: staff.email, role: staff.role, department: staff.department },
      setupRequired: false
    });
  }));

  app.post("/api/auth/login", asyncRoute(async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const staff = await Staff.findOne({ email, active: true }).select("+passwordHash");
    if (!staff?.passwordHash || !(await bcrypt.compare(password, staff.passwordHash))) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }
    setSessionCookie(res, staff);
    res.json({
      user: { id: String(staff._id), name: staff.name, email: staff.email, role: staff.role, department: staff.department }
    });
  }));

  app.get("/api/auth/me", asyncRoute(async (req, res) => {
    res.json({ user: await getSessionUser(req) });
  }));
  app.post("/api/auth/logout", (_req, res) => {
    res.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/"
    });
    res.sendStatus(204);
  });
}

module.exports = { authenticate, registerAuthRoutes, requireRoles };

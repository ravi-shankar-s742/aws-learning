const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db/pool");
const { jwtSecret, jwtExpiresIn } = require("../config");
const logger = require("../logger");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.post("/signup", async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: "Name, email and password are required" });
    if (password.length < 10) return res.status(400).json({ message: "Password must be at least 10 characters" });
    const normalizedEmail = email.trim().toLowerCase();
    const count = await pool.query("SELECT COUNT(*)::int AS count FROM app_users");
    const role = count.rows[0].count === 0 ? "admin" : "user";
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      "INSERT INTO app_users (name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id,name,email,role,created_at",
      [name.trim(), normalizedEmail, passwordHash, role]
    );
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, jwtSecret, { expiresIn: jwtExpiresIn });
    logger.info("User signed up", { userId: user.id, role: user.role });
    res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ message: "Email is already registered" });
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: "Email and password are required" });
    const result = await pool.query("SELECT * FROM app_users WHERE email=$1", [email.trim().toLowerCase()]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ message: "Invalid email or password" });
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, jwtSecret, { expiresIn: jwtExpiresIn });
    logger.info("User logged in", { userId: user.id });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) { next(err); }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const result = await pool.query("SELECT id,name,email,role,created_at FROM app_users WHERE id=$1", [req.user.id]);
    if (!result.rows[0]) return res.status(404).json({ message: "User not found" });
    res.json({ user: result.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;

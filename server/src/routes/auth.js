
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db/pool");
const { jwtSecret, jwtExpiresIn } = require("../config");
const logger = require("../logger");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      accountId: user.account_id
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );
}

// Every independent signup creates a new account and becomes its admin.
router.post("/signup", async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { name, email, password } = req.body || {};

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    if (password.length < 10) {
      return res.status(400).json({
        message: "Password must be at least 10 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 12);

    await client.query("BEGIN");

    const accountResult = await client.query(
      `INSERT INTO accounts (name, owner_user_id)
       VALUES ($1, NULL)
       RETURNING id`,
      [`${name.trim()}'s account`]
    );

    const accountId = accountResult.rows[0].id;

    const userResult = await client.query(
      `INSERT INTO app_users
       (name, email, password_hash, role, account_id, created_by)
       VALUES ($1, $2, $3, 'admin', $4, NULL)
       RETURNING id, name, email, role, account_id, created_at`,
      [name.trim(), normalizedEmail, passwordHash, accountId]
    );

    const user = userResult.rows[0];

    await client.query(
      `UPDATE accounts SET owner_user_id = $1 WHERE id = $2`,
      [user.id, accountId]
    );

    await client.query("COMMIT");

    const token = createToken(user);

    logger.info("New account registered", {
      userId: user.id,
      accountId
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        account_id: user.account_id
      }
    });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    if (err.code === "23505") {
      return res.status(409).json({
        message: "Email is already registered"
      });
    }
    next(err);
  } finally {
    client.release();
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const result = await pool.query(
      `SELECT id, name, email, password_hash, role, account_id
       FROM app_users
       WHERE email = $1`,
      [email.trim().toLowerCase()]
    );

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    if (!user.account_id) {
      return res.status(403).json({
        message: "User account is not configured"
      });
    }

    const token = createToken(user);

    logger.info("User logged in", {
      userId: user.id,
      accountId: user.account_id
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        account_id: user.account_id
      }
    });
  } catch (err) {
    next(err);
  }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, role, account_id, created_at
       FROM app_users
       WHERE id = $1 AND account_id = $2`,
      [req.user.id, req.user.accountId]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

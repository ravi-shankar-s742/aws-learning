const { Pool } = require("pg");
const { databaseUrl, nodeEnv } = require("../config");
const logger = require("../logger");

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  max: Number(process.env.DB_POOL_MAX || 10),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  application_name: "aws-learning-app"
});
pool.on("error", (err) => logger.error("Unexpected idle PostgreSQL client error", { error: err.message }));
module.exports = pool;

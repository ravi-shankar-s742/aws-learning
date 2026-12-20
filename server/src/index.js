const app = require("./app");
const pool = require("./db/pool");
const logger = require("./logger");
const { port } = require("./config");

const server = app.listen(port, () => logger.info("API server started", { port, pid: process.pid, nodeVersion: process.version }));

async function shutdown(signal) {
  logger.info("Graceful shutdown started", { signal });
  server.close(async () => {
    try { await pool.end(); logger.info("Database pool closed"); process.exit(0); }
    catch (err) { logger.error("Shutdown error", { error: err.message }); process.exit(1); }
  });
  setTimeout(() => { logger.error("Graceful shutdown timed out"); process.exit(1); }, 10000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

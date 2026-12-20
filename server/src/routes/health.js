const express = require("express");
const os = require("os");
const pool = require("../db/pool");
const router = express.Router();

router.get("/live", (_req, res) => res.json({ status: "ok", uptimeSeconds: Math.round(process.uptime()) }));
router.get("/ready", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ready", database: "connected" });
  } catch {
    res.status(503).json({ status: "not-ready", database: "unavailable" });
  }
});

// Keep this endpoint internal or protect it before exposing it publicly in production.
router.get("/metrics", async (_req, res) => {
  const memory = process.memoryUsage();
  const cpus = os.cpus();
  res.json({
    process: {
      pid: process.pid,
      uptimeSeconds: Math.round(process.uptime()),
      memoryBytes: { rss: memory.rss, heapTotal: memory.heapTotal, heapUsed: memory.heapUsed, external: memory.external },
      cpuUserMicros: process.cpuUsage().user,
      cpuSystemMicros: process.cpuUsage().system
    },
    host: { loadAverage: os.loadavg(), cpuCount: cpus.length, totalMemoryBytes: os.totalmem(), freeMemoryBytes: os.freemem() }
  });
});
module.exports = router;

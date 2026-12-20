const crypto = require("crypto");
const logger = require("../logger");

module.exports = function requestLogger(req, res, next) {
  const requestId = req.headers["x-request-id"] || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  const started = process.hrtime.bigint();
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
    logger.info("HTTP request", {
      requestId, method: req.method, path: req.originalUrl,
      statusCode: res.statusCode, durationMs: Math.round(durationMs * 100) / 100,
      ip: req.ip, userId: req.user?.id || null
    });
  });
  next();
};

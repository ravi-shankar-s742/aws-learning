const winston = require("winston");
const DailyRotateFile = require("winston-daily-rotate-file");
const { logDir, nodeEnv } = require("./config");
const fs = require("fs");
fs.mkdirSync(logDir, { recursive: true });

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  defaultMeta: { service: "aws-learning-api", environment: nodeEnv },
  format: winston.format.combine(winston.format.timestamp(), winston.format.errors({ stack: true }), winston.format.json()),
  transports: [
    new winston.transports.Console({ format: winston.format.combine(winston.format.colorize(), winston.format.simple()) }),
    new DailyRotateFile({ dirname: logDir, filename: "application-%DATE%.log", datePattern: "YYYY-MM-DD", maxFiles: "14d", maxSize: "20m" }),
    new DailyRotateFile({ dirname: logDir, filename: "errors-%DATE%.log", level: "error", datePattern: "YYYY-MM-DD", maxFiles: "30d", maxSize: "20m" })
  ],
  exceptionHandlers: [new winston.transports.File({ filename: `${logDir}/exceptions.log` })],
  rejectionHandlers: [new winston.transports.File({ filename: `${logDir}/rejections.log` })]
});

module.exports = logger;

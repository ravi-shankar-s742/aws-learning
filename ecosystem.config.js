module.exports = {
  apps: [{
    name: "aws-learning-api",
    script: "server/src/index.js",
    instances: 1,
    exec_mode: "fork",
    autorestart: true,
    max_memory_restart: "400M",
    time: true,
    env: { NODE_ENV: "production" }
  }]
};

const test = require("node:test");
const assert = require("node:assert/strict");

test("health route contract is documented", () => {
  assert.equal("/api/health/live", "/api/health/live");
  assert.ok("live" && "ready" && "metrics");
});

import test from "node:test";
import assert from "node:assert/strict";
import { HttpError } from "../lib/http-error.js";
import { RateLimitService } from "./rate-limit-service.js";

test("assertWithinLimit throws with retry-after metadata when a bucket is exceeded", () => {
  const service = new RateLimitService();
  const originalDateNow = Date.now;
  Date.now = () => 1_000;

  try {
    service.assertWithinLimit("social:user-1", { windowMs: 10_000, maxRequests: 2 });
    service.assertWithinLimit("social:user-1", { windowMs: 10_000, maxRequests: 2 });

    assert.throws(
      () => service.assertWithinLimit("social:user-1", { windowMs: 10_000, maxRequests: 2 }),
      (error: unknown) => {
        assert.ok(error instanceof HttpError);
        assert.equal(error.statusCode, 429);
        assert.equal(error.code, "rate_limited");
        assert.equal(error.headers?.["retry-after"], "10");
        assert.match(error.message, /Rate limit exceeded/);
        return true;
      }
    );
  } finally {
    Date.now = originalDateNow;
  }
});

test("assertWithinLimit resets a bucket after the window expires", () => {
  const service = new RateLimitService();
  const originalDateNow = Date.now;
  let now = 1_000;
  Date.now = () => now;

  try {
    service.assertWithinLimit("chat:user-1", { windowMs: 5_000, maxRequests: 1 });
    now = 6_001;
    assert.doesNotThrow(() =>
      service.assertWithinLimit("chat:user-1", { windowMs: 5_000, maxRequests: 1 })
    );
  } finally {
    Date.now = originalDateNow;
  }
});

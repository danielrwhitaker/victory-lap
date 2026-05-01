import { tooManyRequestsError } from "../lib/http-error.js";

type RateLimitRule = {
  windowMs: number;
  maxRequests: number;
};

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

export class RateLimitService {
  private readonly buckets = new Map<string, RateLimitBucket>();

  assertWithinLimit(key: string, rule: RateLimitRule): void {
    const now = Date.now();
    const currentBucket = this.buckets.get(key);

    if (!currentBucket || currentBucket.resetAt <= now) {
      this.buckets.set(key, {
        count: 1,
        resetAt: now + rule.windowMs
      });
      return;
    }

    if (currentBucket.count >= rule.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((currentBucket.resetAt - now) / 1000));
      throw tooManyRequestsError(
        `Rate limit exceeded. Try again in ${retryAfterSeconds} second(s).`,
        retryAfterSeconds
      );
    }

    currentBucket.count += 1;
    this.buckets.set(key, currentBucket);
  }
}

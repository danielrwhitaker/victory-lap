import test from "node:test";
import assert from "node:assert/strict";
import {
  buildMobileRedirectUrl,
  decodeStravaAuthState,
  handleStravaCallbackQuery,
  validateStravaGrantedScope
} from "./strava-callback.js";

test("decodeStravaAuthState supports legacy plain user ids", () => {
  assert.deepEqual(decodeStravaAuthState("user-1"), { userId: "user-1" });
});

test("validateStravaGrantedScope rejects callbacks without activity read access", () => {
  assert.throws(
    () => validateStravaGrantedScope("read,profile:read_all"),
    /Strava authorization must include activity read access/
  );
});

test("handleStravaCallbackQuery returns a denied-access result without exchanging tokens", async () => {
  let exchangeCalled = false;
  const state = Buffer.from(
    JSON.stringify({
      userId: "user-1",
      mobileRedirectUri: "victorylap://strava/callback"
    }),
    "utf8"
  ).toString("base64url");

  const result = await handleStravaCallbackQuery(
    {
      state,
      error: "access_denied"
    },
    {
      exchangeCodeForAccount: async () => {
        exchangeCalled = true;
        return { id: "account-1" };
      },
      syncUserActivities: async () => ({ imported: 0 })
    }
  );

  assert.equal(exchangeCalled, false);
  assert.equal(result.status, "error");
  assert.equal(
    result.message,
    "Strava access was denied. Approve the requested permissions to connect your account."
  );
  assert.match(
    result.mobileRedirectUrl,
    /^victorylap:\/\/strava\/callback\?status=error&provider=strava&userId=user-1&message=/
  );
});

test("handleStravaCallbackQuery returns an error when granted scopes omit activity access", async () => {
  let exchangeCalled = false;
  const result = await handleStravaCallbackQuery(
    {
      state: "user-1",
      code: "auth-code",
      scope: "read,profile:read_all"
    },
    {
      exchangeCodeForAccount: async () => {
        exchangeCalled = true;
        return { id: "account-1" };
      },
      syncUserActivities: async () => ({ imported: 1 }),
      defaultMobileRedirectUri: "victorylap://strava/callback"
    }
  );

  assert.equal(exchangeCalled, false);
  assert.equal(result.status, "error");
  assert.equal(
    result.message,
    "Strava authorization must include activity read access to sync your runs."
  );
  assert.match(
    result.mobileRedirectUrl,
    /^victorylap:\/\/strava\/callback\?status=error&provider=strava&userId=user-1&message=/
  );
});

test("buildMobileRedirectUrl falls back to the configured mobile redirect uri", () => {
  const result = buildMobileRedirectUrl(undefined, {
    status: "success",
    provider: "strava",
    userId: "user-1"
  });

  assert.match(result, /^victorylap:\/\/strava\/callback\?/);
});

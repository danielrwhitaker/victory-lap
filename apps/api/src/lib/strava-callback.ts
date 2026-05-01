import { config } from "../config.js";

export type StravaCallbackQuery = {
  code?: string;
  state: string;
  scope?: string;
  error?: string;
};

export type StravaCallbackResult = {
  status: "success" | "error";
  message: string;
  mobileRedirectUrl: string;
  imported?: number;
};

export type StravaCallbackHandlerDeps = {
  exchangeCodeForAccount: (code: string, userId: string) => Promise<{ id: string }>;
  syncUserActivities: (userId: string) => Promise<{ imported: number }>;
  defaultMobileRedirectUri?: string;
};

export function decodeStravaAuthState(state: string): {
  userId: string;
  mobileRedirectUri?: string;
} {
  try {
    const parsed = JSON.parse(Buffer.from(state, "base64url").toString("utf8")) as {
      userId?: string;
      mobileRedirectUri?: string;
    };

    if (parsed.userId) {
      return {
        userId: parsed.userId,
        mobileRedirectUri: parsed.mobileRedirectUri
      };
    }
  } catch {
    // Fall back to the legacy plain-user-id state format.
  }

  return {
    userId: state
  };
}

export function validateStravaGrantedScope(scopeValue: string | undefined): void {
  const grantedScopes = new Set(
    (scopeValue ?? "")
      .split(",")
      .map((scope) => scope.trim())
      .filter(Boolean)
  );

  if (!grantedScopes.size) {
    return;
  }

  if (!grantedScopes.has("activity:read") && !grantedScopes.has("activity:read_all")) {
    throw new Error("Strava authorization must include activity read access to sync your runs.");
  }
}

export function buildMobileRedirectUrl(
  baseUri: string | undefined,
  params: Record<string, string>,
  defaultMobileRedirectUri = config.app.mobileRedirectUri
): string {
  const query = new URLSearchParams(params);
  return `${baseUri ?? defaultMobileRedirectUri}?${query.toString()}`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderStravaCompletionPage(params: {
  status: "success" | "error";
  message: string;
  mobileRedirectUrl: string;
  imported?: number;
}) {
  const title = params.status === "success" ? "Strava Connected" : "Strava Connection Failed";
  const detail =
    params.status === "success" && typeof params.imported === "number"
      ? `Imported ${params.imported} activity record(s).`
      : params.message;
  const accent = params.status === "success" ? "#2f855a" : "#c53030";

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>
      :root {
        color-scheme: light;
      }
      body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #f7fafc;
        color: #1a202c;
      }
      main {
        max-width: 420px;
        margin: 0 auto;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        box-sizing: border-box;
      }
      section {
        width: 100%;
        background: #ffffff;
        border-radius: 16px;
        padding: 24px;
        box-shadow: 0 18px 50px rgba(15, 23, 42, 0.12);
      }
      h1 {
        margin: 0 0 12px;
        font-size: 28px;
        color: ${accent};
      }
      p {
        margin: 0 0 12px;
        line-height: 1.5;
      }
      a.button {
        display: inline-block;
        margin-top: 12px;
        padding: 12px 16px;
        border-radius: 10px;
        background: #111827;
        color: #ffffff;
        text-decoration: none;
        font-weight: 600;
      }
      code {
        display: block;
        margin-top: 12px;
        padding: 12px;
        border-radius: 10px;
        background: #edf2f7;
        font-size: 12px;
        word-break: break-all;
      }
    </style>
  </head>
  <body>
    <main>
      <section>
        <h1>${escapeHtml(title)}</h1>
        <p>${escapeHtml(detail)}</p>
        <p>Return to Expo Go. The app will refresh when it becomes active again.</p>
        <p>If you are using a development build, the button below should reopen the app directly.</p>
        <a class="button" href="${escapeHtml(params.mobileRedirectUrl)}">Open app</a>
        <code>${escapeHtml(params.mobileRedirectUrl)}</code>
      </section>
    </main>
  </body>
</html>`;
}

export async function handleStravaCallbackQuery(
  query: StravaCallbackQuery,
  deps: StravaCallbackHandlerDeps
): Promise<StravaCallbackResult> {
  const authState = decodeStravaAuthState(query.state);

  if (query.error) {
    const message =
      query.error === "access_denied"
        ? "Strava access was denied. Approve the requested permissions to connect your account."
        : `Strava authorization failed: ${query.error}`;

    return {
      status: "error",
      message,
      mobileRedirectUrl: buildMobileRedirectUrl(
        authState.mobileRedirectUri,
        {
          status: "error",
          provider: "strava",
          userId: authState.userId,
          message
        },
        deps.defaultMobileRedirectUri
      )
    };
  }

  try {
    if (!query.code) {
      throw new Error("Strava authorization did not return a valid code.");
    }

    validateStravaGrantedScope(query.scope);
    const account = await deps.exchangeCodeForAccount(query.code, authState.userId);
    const sync = await deps.syncUserActivities(authState.userId);

    return {
      status: "success",
      message: "Strava connected.",
      imported: sync.imported,
      mobileRedirectUrl: buildMobileRedirectUrl(
        authState.mobileRedirectUri,
        {
          status: "success",
          provider: "strava",
          userId: authState.userId,
          imported: String(sync.imported),
          accountId: account.id
        },
        deps.defaultMobileRedirectUri
      )
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Strava connection failed";

    return {
      status: "error",
      message,
      mobileRedirectUrl: buildMobileRedirectUrl(
        authState.mobileRedirectUri,
        {
          status: "error",
          provider: "strava",
          userId: authState.userId,
          message
        },
        deps.defaultMobileRedirectUri
      )
    };
  }
}

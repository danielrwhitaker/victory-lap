import { createClient } from "@supabase/supabase-js";
import { config } from "../config.js";
import { serviceUnavailableError, unauthorizedError } from "../lib/http-error.js";

type AuthenticatedUser = {
  id: string;
  email: string;
};

function getSupabaseClient() {
  if (!config.supabase.url || !config.supabase.publishableKey) {
    throw serviceUnavailableError(
      "Missing Supabase configuration. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or SUPABASE_ANON_KEY)."
    );
  }

  return createClient(config.supabase.url, config.supabase.publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

export class AuthService {
  async authenticateFromAuthorizationHeader(header?: string): Promise<AuthenticatedUser> {
    const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : null;

    if (!token) {
      throw unauthorizedError("Missing bearer token.");
    }

    const supabase = getSupabaseClient();
    const {
      data: { user },
      error
    } = await supabase.auth.getUser(token);

    if (error || !user?.email) {
      throw unauthorizedError("Invalid auth token.");
    }

    return {
      id: user.id,
      email: user.email
    };
  }
}

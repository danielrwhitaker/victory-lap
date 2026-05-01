import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { WebSocket } from "ws";

const apiBaseUrl = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
  throw new Error("Missing SUPABASE_URL, SUPABASE_ANON_KEY/SUPABASE_PUBLISHABLE_KEY, or SUPABASE_SERVICE_ROLE_KEY.");
}

const adminSupabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

function createUserClient() {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

async function api(path, accessToken, init = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers ?? {})
    }
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${init.method ?? "GET"} ${path} failed: ${response.status} ${text}`);
  }

  return response.json();
}

async function createAndSignInUser(prefix) {
  const email = `codex-${prefix}-${Date.now()}@example.com`;
  const password = `CoachAthlete!${Date.now()}`;

  const { data: created, error: createError } = await adminSupabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true
  });
  if (createError || !created.user) {
    throw createError ?? new Error(`Unable to create ${prefix} user.`);
  }

  const client = createUserClient();
  const { data: signedIn, error: signInError } = await client.auth.signInWithPassword({
    email,
    password
  });
  if (signInError || !signedIn.session?.access_token) {
    throw signInError ?? new Error(`Unable to sign in ${prefix} user.`);
  }

  return {
    userId: created.user.id,
    email,
    accessToken: signedIn.session.access_token
  };
}

function connectRealtime(accessToken, label) {
  const realtimeUrl = new URL(apiBaseUrl);
  realtimeUrl.protocol = realtimeUrl.protocol === "https:" ? "wss:" : "ws:";
  realtimeUrl.pathname = "/realtime";
  realtimeUrl.search = new URLSearchParams({ accessToken }).toString();

  const messages = [];
  const socket = new WebSocket(realtimeUrl);

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Timed out connecting ${label} realtime socket.`));
    }, 10000);

    socket.on("open", () => {
      clearTimeout(timeout);
      resolve({
        socket,
        messages
      });
    });

    socket.on("message", (raw) => {
      try {
        messages.push(JSON.parse(raw.toString()));
      } catch (error) {
        messages.push({ type: "parse_error", error: String(error), raw: raw.toString() });
      }
    });

    socket.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
  });
}

async function waitFor(predicate, timeoutMs, errorMessage) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const result = await predicate();
    if (result) {
      return result;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(errorMessage);
}

function hasAssignmentInvalidate(messages) {
  return messages.some(
    (message) =>
      message?.type === "invalidate" &&
      Array.isArray(message.scopes) &&
      message.scopes.includes("assignments") &&
      message.scopes.includes("dashboard") &&
      message.scopes.includes("team")
  );
}

async function main() {
  const coach = await createAndSignInUser("coach");
  const athlete = await createAndSignInUser("athlete");

  const createdUserIds = [coach.userId, athlete.userId];
  let clubId = null;
  let coachSocket;
  let athleteSocket;

  try {
    await api("/me/profile", coach.accessToken);
    await api("/me/profile", athlete.accessToken);

    await api("/me/profile", coach.accessToken, {
      method: "PUT",
      body: JSON.stringify({
        displayName: "Validation Coach",
        homeCity: "Los Angeles",
        shareOnlineStatus: false,
        weeklyMileageTarget: 40
      })
    });
    await api("/me/profile", athlete.accessToken, {
      method: "PUT",
      body: JSON.stringify({
        displayName: "Validation Athlete",
        homeCity: "San Diego",
        shareOnlineStatus: false,
        weeklyMileageTarget: 35
      })
    });

    const coachRealtime = await connectRealtime(coach.accessToken, "coach");
    const athleteRealtime = await connectRealtime(athlete.accessToken, "athlete");
    coachSocket = coachRealtime.socket;
    athleteSocket = athleteRealtime.socket;

    const clubResponse = await api("/me/clubs", coach.accessToken, {
      method: "POST",
      body: JSON.stringify({
        name: `Validation Club ${Date.now()}`,
        description: "Assignment validation club",
        city: "Los Angeles",
        latitude: 34.0522,
        longitude: -118.2437,
        skillBand: "intermediate",
        paceMin: 7.5,
        paceMax: 9.5,
        weeklyMileageMin: 20,
        weeklyMileageMax: 60,
        visibility: "private"
      })
    });
    clubId = clubResponse.club.id;

    await api(`/clubs/${clubId}/join`, athlete.accessToken, {
      method: "POST"
    });

    const athleteMessageCountBeforeCreate = athleteRealtime.messages.length;

    const assignmentResponse = await api(`/clubs/${clubId}/coach/assignments`, coach.accessToken, {
      method: "POST",
      body: JSON.stringify({
        title: "Validation Upload Assignment",
        description: "Submit a short note so the coach can review it.",
        dueAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        type: "strength",
        kind: "upload",
        selectedAll: false,
        selectedGroupIds: [],
        selectedMemberIds: [athlete.userId]
      })
    });
    const assignmentId = assignmentResponse.assignment.id;

    await waitFor(
      async () => hasAssignmentInvalidate(athleteRealtime.messages.slice(athleteMessageCountBeforeCreate)),
      10000,
      "Athlete realtime socket did not receive assignment invalidation after coach creation."
    );

    const athleteAssignmentsAfterCreate = await api("/me/assignments", athlete.accessToken);
    const athleteAssignment = athleteAssignmentsAfterCreate.assignments.find((assignment) => assignment.id === assignmentId);
    if (!athleteAssignment || athleteAssignment.status !== "assigned") {
      throw new Error("Athlete did not receive assigned assignment after coach creation.");
    }

    const coachMessageCountBeforeSubmit = coachRealtime.messages.length;

    await api(`/assignments/${assignmentId}/submissions`, athlete.accessToken, {
      method: "POST",
      body: JSON.stringify({
        notes: "Completed the assignment on the athlete device."
      })
    });

    await waitFor(
      async () => hasAssignmentInvalidate(coachRealtime.messages.slice(coachMessageCountBeforeSubmit)),
      10000,
      "Coach realtime socket did not receive assignment invalidation after athlete submission."
    );

    const coachWorkspaceAfterSubmit = await api(`/clubs/${clubId}/coach/workspace`, coach.accessToken);
    const coachAssignmentAfterSubmit = coachWorkspaceAfterSubmit.workspace.assignments.find((assignment) => assignment.id === assignmentId);
    if (!coachAssignmentAfterSubmit) {
      throw new Error("Coach workspace did not contain the created assignment.");
    }
    const awaitingReviewSubmission = coachAssignmentAfterSubmit.submissionSummaries.find(
      (submission) => submission.athleteId === athlete.userId && submission.status === "submitted"
    );
    if (!awaitingReviewSubmission) {
      throw new Error("Coach workspace did not show the athlete submission as awaiting review.");
    }

    const athleteMessageCountBeforeReview = athleteRealtime.messages.length;

    await api(`/clubs/${clubId}/coach/assignments/${assignmentId}/review`, coach.accessToken, {
      method: "POST",
      body: JSON.stringify({
        athleteId: athlete.userId,
        coachReviewNote: "Reviewed live: good follow-through and clear submission."
      })
    });

    await waitFor(
      async () =>
        athleteRealtime.messages.slice(athleteMessageCountBeforeReview).some(
          (message) =>
            message?.type === "invalidate" &&
            Array.isArray(message.scopes) &&
            message.scopes.includes("assignments")
        ),
      10000,
      "Athlete realtime socket did not receive invalidation after coach review."
    );

    const athleteAssignmentsAfterReview = await api("/me/assignments", athlete.accessToken);
    const reviewedAssignment = athleteAssignmentsAfterReview.assignments.find((assignment) => assignment.id === assignmentId);
    if (!reviewedAssignment) {
      throw new Error("Reviewed assignment not found on athlete account.");
    }
    if (reviewedAssignment.status !== "reviewed") {
      throw new Error(`Expected athlete assignment status reviewed, got ${reviewedAssignment.status}.`);
    }
    if (!reviewedAssignment.reviewedAt) {
      throw new Error("Athlete assignment missing reviewedAt after coach review.");
    }
    if (reviewedAssignment.coachReviewNote !== "Reviewed live: good follow-through and clear submission.") {
      throw new Error("Athlete assignment missing the persisted coach review note.");
    }

    const coachWorkspaceAfterReview = await api(`/clubs/${clubId}/coach/workspace`, coach.accessToken);
    const reviewedCoachAssignment = coachWorkspaceAfterReview.workspace.assignments.find((assignment) => assignment.id === assignmentId);
    const reviewedSubmission = reviewedCoachAssignment?.submissionSummaries.find((submission) => submission.athleteId === athlete.userId);
    if (!reviewedSubmission || reviewedSubmission.status !== "reviewed") {
      throw new Error("Coach workspace did not reflect the reviewed submission.");
    }

    console.log(JSON.stringify({
      ok: true,
      clubId,
      assignmentId,
      coachRealtimeMessages: coachRealtime.messages,
      athleteRealtimeMessages: athleteRealtime.messages,
      athleteAssignmentAfterReview: {
        status: reviewedAssignment.status,
        reviewedAt: reviewedAssignment.reviewedAt,
        coachReviewNote: reviewedAssignment.coachReviewNote
      },
      coachSubmissionAfterReview: reviewedSubmission
    }, null, 2));
  } finally {
    if (coachSocket) {
      coachSocket.close();
    }
    if (athleteSocket) {
      athleteSocket.close();
    }
    if (clubId) {
      try {
        await api(`/clubs/${clubId}`, coach.accessToken, { method: "DELETE" });
      } catch {}
    }
    for (const userId of createdUserIds) {
      try {
        await adminSupabase.auth.admin.deleteUser(userId);
      } catch {}
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

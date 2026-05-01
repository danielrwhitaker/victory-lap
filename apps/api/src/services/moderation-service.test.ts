import test from "node:test";
import assert from "node:assert/strict";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../db/client.js";
import { ModerationService } from "./moderation-service.js";

test("createReport rejects reporting your own social post", async () => {
  const service = new ModerationService({} as never, {} as never);
  const originalSocialPostFindUnique = prisma.socialPost.findUnique;

  (prisma.socialPost as any).findUnique = async () => ({
    authorId: "user-1"
  });

  try {
    await assert.rejects(
      () =>
        service.createReport("user-1", {
          targetType: "social_post",
          targetId: "post-1",
          reason: "Spam"
        }),
      (error: unknown) => {
        assert.ok(error instanceof HttpError);
        assert.equal(error.statusCode, 403);
        assert.equal(error.message, "You cannot report your own content.");
        return true;
      }
    );
  } finally {
    (prisma.socialPost as any).findUnique = originalSocialPostFindUnique;
  }
});

test("createReport rejects duplicate open reports from the same reporter", async () => {
  const realtimeService = {
    invalidateUsers: () => {},
    upsertContentReport: () => {}
  };
  const service = new ModerationService({} as never, realtimeService as never);
  const originalChatMessageFindUnique = prisma.chatMessage.findUnique;
  const originalContentReportFindFirst = prisma.contentReport.findFirst;

  (prisma.chatMessage as any).findUnique = async () => ({
    senderId: "user-2"
  });
  (prisma.contentReport as any).findFirst = async () => ({
    id: "report-1"
  });

  try {
    await assert.rejects(
      () =>
        service.createReport("user-1", {
          targetType: "chat_message",
          targetId: "message-1",
          reason: "Harassment"
        }),
      (error: unknown) => {
        assert.ok(error instanceof HttpError);
        assert.equal(error.statusCode, 409);
        assert.equal(error.message, "You already have an open report for this content.");
        return true;
      }
    );
  } finally {
    (prisma.chatMessage as any).findUnique = originalChatMessageFindUnique;
    (prisma.contentReport as any).findFirst = originalContentReportFindFirst;
  }
});

test("createReport creates a new report when target is valid and not already open", async () => {
  const realtimeCalls: any[] = [];
  const realtimeService = {
    invalidateUsers: (...args: any[]) => realtimeCalls.push(["invalidateUsers", ...args]),
    upsertContentReport: (payload: any) => realtimeCalls.push(["upsertContentReport", payload])
  };
  const service = new ModerationService({} as never, realtimeService as never);
  const originalProgramReviewFindUnique = prisma.programReview.findUnique;
  const originalContentReportFindFirst = prisma.contentReport.findFirst;
  const originalContentReportCreate = prisma.contentReport.create;

  (prisma.programReview as any).findUnique = async () => ({
    authorUserId: "user-2"
  });
  (prisma.contentReport as any).findFirst = async () => null;
  (prisma.contentReport as any).create = async () => ({
    id: "report-2",
    targetType: "program_review",
    targetId: "review-1",
    reason: "Abusive language",
    details: "Contains a personal attack",
    status: "open",
    reviewedNotes: null,
    updatedAt: new Date("2026-04-12T00:00:00.000Z"),
    reporter: {
      id: "user-1",
      displayName: "Reporter Example"
    }
  });

  try {
    const report = await service.createReport("user-1", {
      targetType: "program_review",
      targetId: "review-1",
      reason: "Abusive language",
      details: "Contains a personal attack"
    });

    assert.equal(report.id, "report-2");
    assert.equal(report.targetType, "program_review");
    assert.equal(realtimeCalls.length, 2);
  } finally {
    (prisma.programReview as any).findUnique = originalProgramReviewFindUnique;
    (prisma.contentReport as any).findFirst = originalContentReportFindFirst;
    (prisma.contentReport as any).create = originalContentReportCreate;
  }
});

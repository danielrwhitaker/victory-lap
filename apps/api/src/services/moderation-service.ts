import type { ContentReportSummary } from "@victorylap/domain";
import { prisma } from "../db/client.js";
import { conflictError, forbiddenError, notFoundError } from "../lib/http-error.js";
import { NotificationService } from "./notification-service.js";
import { realtimeService as sharedRealtimeService, RealtimeService } from "./realtime-service.js";

type ReportInput = {
  targetType: "chat_message" | "social_post" | "brand_deal_application" | "program_review";
  targetId: string;
  reason: string;
  details?: string;
};

function summarizeTarget(report: {
  targetType: "chat_message" | "social_post" | "brand_deal_application" | "program_review";
  targetId: string;
  chatMessage?: { body: string } | null;
  socialPost?: { content: string } | null;
  brandDealApplication?: { pitch: string } | null;
  programReview?: { body: string } | null;
}): string {
  if (report.targetType === "chat_message") {
    return report.chatMessage?.body ?? `Chat message ${report.targetId}`;
  }

  if (report.targetType === "social_post") {
    return report.socialPost?.content ?? `Social post ${report.targetId}`;
  }

  if (report.targetType === "program_review") {
    return report.programReview?.body ?? `Program review ${report.targetId}`;
  }

  return report.brandDealApplication?.pitch ?? `Brand deal application ${report.targetId}`;
}

export class ModerationService {
  constructor(
    private readonly notificationService = new NotificationService(),
    private readonly realtimeService: RealtimeService = sharedRealtimeService
  ) {}

  async createReport(userId: string, input: ReportInput): Promise<ContentReportSummary> {
    const targetOwnerUserId = await this.resolveTargetOwnerUserId(input.targetType, input.targetId);

    if (targetOwnerUserId === userId) {
      throw forbiddenError("You cannot report your own content.");
    }

    const existingOpenReport = await prisma.contentReport.findFirst({
      where: {
        reporterUserId: userId,
        targetType: input.targetType,
        targetId: input.targetId,
        status: "open"
      },
      select: {
        id: true
      }
    });

    if (existingOpenReport) {
      throw conflictError("You already have an open report for this content.");
    }

    const report = await prisma.contentReport.create({
      data: {
        reporterUserId: userId,
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason,
        details: input.details
      },
      include: {
        reporter: {
          select: {
            id: true,
            displayName: true
          }
        }
      }
    });

    this.realtimeService.invalidateUsers([userId], ["profile"]);
    this.realtimeService.upsertContentReport({
      id: report.id,
      reporterUserId: report.reporter.id,
      reporterName: report.reporter.displayName,
      targetType: report.targetType,
      targetId: report.targetId,
      targetSummary: `${report.targetType.replaceAll("_", " ")} reported`,
      reason: report.reason,
      details: report.details ?? undefined,
      status: report.status,
      reviewedNotes: report.reviewedNotes ?? undefined,
      updatedAt: report.updatedAt.toISOString()
    });

    return {
      id: report.id,
      reporterUserId: report.reporter.id,
      reporterName: report.reporter.displayName,
      targetType: report.targetType,
      targetId: report.targetId,
      targetSummary: `${report.targetType.replaceAll("_", " ")} reported`,
      reason: report.reason,
      details: report.details ?? undefined,
      status: report.status,
      reviewedNotes: report.reviewedNotes ?? undefined,
      updatedAt: report.updatedAt.toISOString()
    };
  }

  async listReports(): Promise<ContentReportSummary[]> {
    const reports = await prisma.contentReport.findMany({
      include: {
        reporter: {
          select: {
            id: true,
            displayName: true
          }
        }
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }]
    });

    const targetIdsByType = {
      chat_message: reports.filter((report) => report.targetType === "chat_message").map((report) => report.targetId),
      social_post: reports.filter((report) => report.targetType === "social_post").map((report) => report.targetId),
      brand_deal_application: reports
        .filter((report) => report.targetType === "brand_deal_application")
        .map((report) => report.targetId),
      program_review: reports.filter((report) => report.targetType === "program_review").map((report) => report.targetId)
    };

    const [chatMessages, socialPosts, applications, programReviews] = await Promise.all([
      targetIdsByType.chat_message.length
        ? prisma.chatMessage.findMany({
            where: { id: { in: targetIdsByType.chat_message } },
            select: { id: true, body: true }
          })
        : Promise.resolve([]),
      targetIdsByType.social_post.length
        ? prisma.socialPost.findMany({
            where: { id: { in: targetIdsByType.social_post } },
            select: { id: true, content: true }
          })
        : Promise.resolve([]),
      targetIdsByType.brand_deal_application.length
        ? prisma.brandDealApplication.findMany({
            where: { id: { in: targetIdsByType.brand_deal_application } },
            select: { id: true, pitch: true }
          })
        : Promise.resolve([]),
      targetIdsByType.program_review.length
        ? prisma.programReview.findMany({
            where: { id: { in: targetIdsByType.program_review } },
            select: { id: true, body: true }
          })
        : Promise.resolve([])
    ]);

    const chatMessageMap = new Map(chatMessages.map((message) => [message.id, message]));
    const socialPostMap = new Map(socialPosts.map((post) => [post.id, post]));
    const applicationMap = new Map(applications.map((application) => [application.id, application]));
    const programReviewMap = new Map(programReviews.map((review) => [review.id, review]));

    return reports.map((report) => ({
      id: report.id,
      reporterUserId: report.reporter.id,
      reporterName: report.reporter.displayName,
      targetType: report.targetType,
      targetId: report.targetId,
      targetSummary: summarizeTarget({
        targetType: report.targetType,
        targetId: report.targetId,
        chatMessage: chatMessageMap.get(report.targetId),
        socialPost: socialPostMap.get(report.targetId),
        brandDealApplication: applicationMap.get(report.targetId),
        programReview: programReviewMap.get(report.targetId)
      }),
      reason: report.reason,
      details: report.details ?? undefined,
      status: report.status,
      reviewedNotes: report.reviewedNotes ?? undefined,
      updatedAt: report.updatedAt.toISOString()
    }));
  }

  async listReportsForUser(userId: string): Promise<ContentReportSummary[]> {
    const reports = await prisma.contentReport.findMany({
      where: {
        reporterUserId: userId
      },
      include: {
        reporter: {
          select: {
            id: true,
            displayName: true
          }
        }
      },
      orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }]
    });

    const targetIdsByType = {
      chat_message: reports.filter((report) => report.targetType === "chat_message").map((report) => report.targetId),
      social_post: reports.filter((report) => report.targetType === "social_post").map((report) => report.targetId),
      brand_deal_application: reports
        .filter((report) => report.targetType === "brand_deal_application")
        .map((report) => report.targetId),
      program_review: reports.filter((report) => report.targetType === "program_review").map((report) => report.targetId)
    };

    const [chatMessages, socialPosts, applications, programReviews] = await Promise.all([
      targetIdsByType.chat_message.length
        ? prisma.chatMessage.findMany({
            where: { id: { in: targetIdsByType.chat_message } },
            select: { id: true, body: true }
          })
        : Promise.resolve([]),
      targetIdsByType.social_post.length
        ? prisma.socialPost.findMany({
            where: { id: { in: targetIdsByType.social_post } },
            select: { id: true, content: true }
          })
        : Promise.resolve([]),
      targetIdsByType.brand_deal_application.length
        ? prisma.brandDealApplication.findMany({
            where: { id: { in: targetIdsByType.brand_deal_application } },
            select: { id: true, pitch: true }
          })
        : Promise.resolve([]),
      targetIdsByType.program_review.length
        ? prisma.programReview.findMany({
            where: { id: { in: targetIdsByType.program_review } },
            select: { id: true, body: true }
          })
        : Promise.resolve([])
    ]);

    const chatMessageMap = new Map(chatMessages.map((message) => [message.id, message]));
    const socialPostMap = new Map(socialPosts.map((post) => [post.id, post]));
    const applicationMap = new Map(applications.map((application) => [application.id, application]));
    const programReviewMap = new Map(programReviews.map((review) => [review.id, review]));

    return reports.map((report) => ({
      id: report.id,
      reporterUserId: report.reporter.id,
      reporterName: report.reporter.displayName,
      targetType: report.targetType,
      targetId: report.targetId,
      targetSummary: summarizeTarget({
        targetType: report.targetType,
        targetId: report.targetId,
        chatMessage: chatMessageMap.get(report.targetId),
        socialPost: socialPostMap.get(report.targetId),
        brandDealApplication: applicationMap.get(report.targetId),
        programReview: programReviewMap.get(report.targetId)
      }),
      reason: report.reason,
      details: report.details ?? undefined,
      status: report.status,
      reviewedNotes: report.reviewedNotes ?? undefined,
      updatedAt: report.updatedAt.toISOString()
    }));
  }

  async reviewReport(
    reportId: string,
    input: { status: "reviewed" | "dismissed" | "actioned"; reviewedNotes?: string }
  ): Promise<ContentReportSummary> {
    const report = await prisma.contentReport.update({
      where: { id: reportId },
      data: {
        status: input.status,
        reviewedNotes: input.reviewedNotes,
        reviewedAt: new Date()
      },
      include: {
        reporter: {
          select: {
            id: true,
            displayName: true
          }
        }
      }
    });

    const targetSummary = `${report.targetType.replaceAll("_", " ")} reviewed`;

    await this.notificationService.sendPushToUsers([report.reporter.id], {
      title: "Safety report updated",
      body: `Your report was marked ${input.status.replaceAll("_", " ")}.`,
      data: {
        tab: "profile",
        reportId: report.id
      }
    });

    this.realtimeService.invalidateUsers([report.reporter.id], ["profile"]);
    this.realtimeService.upsertContentReport({
      id: report.id,
      reporterUserId: report.reporter.id,
      reporterName: report.reporter.displayName,
      targetType: report.targetType,
      targetId: report.targetId,
      targetSummary,
      reason: report.reason,
      details: report.details ?? undefined,
      status: report.status,
      reviewedNotes: report.reviewedNotes ?? undefined,
      updatedAt: report.updatedAt.toISOString()
    });

    return {
      id: report.id,
      reporterUserId: report.reporter.id,
      reporterName: report.reporter.displayName,
      targetType: report.targetType,
      targetId: report.targetId,
      targetSummary,
      reason: report.reason,
      details: report.details ?? undefined,
      status: report.status,
      reviewedNotes: report.reviewedNotes ?? undefined,
      updatedAt: report.updatedAt.toISOString()
    };
  }

  private async resolveTargetOwnerUserId(
    targetType: "chat_message" | "social_post" | "brand_deal_application" | "program_review",
    targetId: string
  ): Promise<string> {
    if (targetType === "chat_message") {
      const record = await prisma.chatMessage.findUnique({
        where: { id: targetId },
        select: { senderId: true }
      });
      if (!record) throw notFoundError("Chat message not found.");
      return record.senderId;
    }

    if (targetType === "social_post") {
      const record = await prisma.socialPost.findUnique({
        where: { id: targetId },
        select: { authorId: true }
      });
      if (!record) throw notFoundError("Social post not found.");
      return record.authorId;
    }

    if (targetType === "brand_deal_application") {
      const record = await prisma.brandDealApplication.findUnique({
        where: { id: targetId },
        select: { userId: true }
      });
      if (!record) throw notFoundError("Brand deal application not found.");
      return record.userId;
    }

    const review = await prisma.programReview.findUnique({
      where: { id: targetId },
      select: { authorUserId: true }
    });
    if (!review) throw notFoundError("Program review not found.");
    return review.authorUserId;
  }
}

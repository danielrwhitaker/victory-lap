import { WebSocket } from "ws";
import type {
  AdminAuditEntry,
  BrandDealApplicationReview,
  BrandDealOpportunity,
  ChatConversationSummary,
  ContentReportSummary,
  PendingCoachVerificationReview,
  PendingNilPartnerVerificationReview
} from "@victorylap/domain";
import { prisma } from "../db/client.js";

type RealtimeScope =
  | "chat"
  | "dashboard"
  | "deals"
  | "profile"
  | "admin"
  | "recruiting"
  | "assignments"
  | "team";

type RealtimeMessage =
  | {
      type: "connected";
      channel: "user" | "admin";
    }
  | {
      type: "chat_conversation_upsert";
      conversation: ChatConversationSummary;
    }
  | {
      type: "chat_typing";
      conversationId: string;
      userId: string;
      userName: string;
    }
  | {
      type: "chat_presence";
      userId: string;
      isOnline: boolean;
    }
  | {
      type: "nil_opportunity_upsert";
      opportunity: BrandDealOpportunity;
    }
  | {
      type: "brand_deal_application_upsert";
      application: BrandDealApplicationReview;
    }
  | {
      type: "invalidate";
      scopes: RealtimeScope[];
      conversationId?: string;
    }
  | {
      type: "admin_pending_coach_verification_upsert";
      review: PendingCoachVerificationReview;
    }
  | {
      type: "admin_pending_coach_verification_remove";
      userId: string;
    }
  | {
      type: "admin_pending_nil_partner_verification_upsert";
      review: PendingNilPartnerVerificationReview;
    }
  | {
      type: "admin_pending_nil_partner_verification_remove";
      userId: string;
    }
  | {
      type: "admin_content_report_upsert";
      report: ContentReportSummary;
    }
  | {
      type: "admin_audit_entry_upsert";
      entry: AdminAuditEntry;
    };

export class RealtimeService {
  private readonly userSockets = new Map<string, Set<WebSocket>>();

  private readonly adminSockets = new Set<WebSocket>();

  registerUserSocket(userId: string, socket: WebSocket): void {
    const sockets = this.userSockets.get(userId) ?? new Set<WebSocket>();
    const wasOnline = sockets.size > 0;
    sockets.add(socket);
    this.userSockets.set(userId, sockets);

    socket.on("close", () => {
      sockets.delete(socket);
      if (!sockets.size) {
        void this.broadcastPresence(userId, false);
      }
      if (!sockets.size) {
        this.userSockets.delete(userId);
      }
    });
    socket.on("message", (raw) => {
      void this.handleUserSocketMessage(userId, raw.toString());
    });

    if (!wasOnline) {
      void this.broadcastPresence(userId, true);
    }

    this.send(socket, {
      type: "connected",
      channel: "user"
    });
  }

  registerAdminSocket(socket: WebSocket): void {
    this.adminSockets.add(socket);

    socket.on("close", () => {
      this.adminSockets.delete(socket);
    });

    this.send(socket, {
      type: "connected",
      channel: "admin"
    });
  }

  sendConversationToUser(userId: string, conversation: ChatConversationSummary): void {
    const sockets = this.userSockets.get(userId);

    if (!sockets?.size) {
      return;
    }

    const message: RealtimeMessage = {
      type: "chat_conversation_upsert",
      conversation
    };

    for (const socket of sockets) {
      this.send(socket, message);
    }
  }

  sendNilOpportunityToUser(userId: string, opportunity: BrandDealOpportunity): void {
    this.sendToUsers([userId], {
      type: "nil_opportunity_upsert",
      opportunity
    });
  }

  broadcastNilOpportunity(opportunity: BrandDealOpportunity): void {
    const message: RealtimeMessage = {
      type: "nil_opportunity_upsert",
      opportunity
    };

    for (const sockets of this.userSockets.values()) {
      for (const socket of sockets) {
        this.send(socket, message);
      }
    }
  }

  sendBrandDealApplicationToUser(userId: string, application: BrandDealApplicationReview): void {
    this.sendToUsers([userId], {
      type: "brand_deal_application_upsert",
      application
    });
  }

  invalidateUsers(userIds: string[], scopes: RealtimeScope[], extras?: { conversationId?: string }): void {
    const uniqueUserIds = [...new Set(userIds.filter(Boolean))];

    if (!uniqueUserIds.length) {
      return;
    }

    const message: RealtimeMessage = {
      type: "invalidate",
      scopes,
      conversationId: extras?.conversationId
    };

    for (const userId of uniqueUserIds) {
      this.sendToUsers([userId], message);
    }
  }

  invalidateAdmins(scopes: RealtimeScope[] = ["admin"]): void {
    if (!this.adminSockets.size) {
      return;
    }

    const message: RealtimeMessage = {
      type: "invalidate",
      scopes
    };

    for (const socket of this.adminSockets) {
      this.send(socket, message);
    }
  }

  upsertPendingCoachVerification(review: PendingCoachVerificationReview): void {
    this.sendToAdmins({
      type: "admin_pending_coach_verification_upsert",
      review
    });
  }

  removePendingCoachVerification(userId: string): void {
    this.sendToAdmins({
      type: "admin_pending_coach_verification_remove",
      userId
    });
  }

  upsertPendingNilPartnerVerification(review: PendingNilPartnerVerificationReview): void {
    this.sendToAdmins({
      type: "admin_pending_nil_partner_verification_upsert",
      review
    });
  }

  removePendingNilPartnerVerification(userId: string): void {
    this.sendToAdmins({
      type: "admin_pending_nil_partner_verification_remove",
      userId
    });
  }

  upsertContentReport(report: ContentReportSummary): void {
    this.sendToAdmins({
      type: "admin_content_report_upsert",
      report
    });
  }

  upsertAdminAuditEntry(entry: AdminAuditEntry): void {
    this.sendToAdmins({
      type: "admin_audit_entry_upsert",
      entry
    });
  }

  isUserOnline(userId: string): boolean {
    return Boolean(this.userSockets.get(userId)?.size);
  }

  private async handleUserSocketMessage(userId: string, rawMessage: string): Promise<void> {
    try {
      const message = JSON.parse(rawMessage) as {
        type?: string;
        conversationId?: string;
      };

      if (message.type === "typing" && message.conversationId) {
        await this.broadcastTyping(userId, message.conversationId);
      }
    } catch {
      return;
    }
  }

  private async broadcastTyping(userId: string, conversationId: string): Promise<void> {
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId
        }
      }
    });

    if (!participant) {
      return;
    }

    const [sender, recipients] = await Promise.all([
      prisma.user.findUnique({
        where: {
          id: userId
        },
        select: {
          displayName: true
        }
      }),
      prisma.chatParticipant.findMany({
        where: {
          conversationId,
          userId: {
            not: userId
          }
        },
        select: {
          userId: true
        }
      })
    ]);

    if (!sender || !recipients.length) {
      return;
    }

    this.sendToUsers(
      recipients.map((recipient) => recipient.userId),
      {
        type: "chat_typing",
        conversationId,
        userId,
        userName: sender.displayName
      }
    );
  }

  private async broadcastPresence(userId: string, isOnline: boolean): Promise<void> {
    const user = await prisma.user.findUnique({
      where: {
        id: userId
      },
      select: {
        shareOnlineStatus: true
      }
    });

    if (!user?.shareOnlineStatus) {
      return;
    }

    const participants = await prisma.chatParticipant.findMany({
      where: {
        conversation: {
          participants: {
            some: {
              userId
            }
          }
        },
        userId: {
          not: userId
        }
      },
      select: {
        userId: true
      }
    });

    this.sendToUsers(
      participants.map((participant) => participant.userId),
      {
        type: "chat_presence",
        userId,
        isOnline
      }
    );
  }

  private sendToUsers(userIds: string[], message: RealtimeMessage): void {
    const uniqueUserIds = [...new Set(userIds.filter(Boolean))];

    for (const userId of uniqueUserIds) {
      const sockets = this.userSockets.get(userId);
      if (!sockets?.size) {
        continue;
      }

      for (const socket of sockets) {
        this.send(socket, message);
      }
    }
  }

  private sendToAdmins(message: RealtimeMessage): void {
    for (const socket of this.adminSockets) {
      this.send(socket, message);
    }
  }

  private send(socket: WebSocket, message: RealtimeMessage): void {
    if (socket.readyState !== WebSocket.OPEN) {
      return;
    }

    socket.send(JSON.stringify(message));
  }
}

export const realtimeService = new RealtimeService();

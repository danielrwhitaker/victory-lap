import type { ChatConversationSummary } from "@victorylap/domain";
import type {
  AdminAuditEntry,
  BrandDealApplicationReview,
  BrandDealOpportunity,
  ContentReportSummary,
  PendingCoachVerificationReview,
  PendingNilPartnerVerificationReview
} from "@victorylap/domain";

export type RealtimeMessage =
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
      scopes: Array<
        "chat" | "dashboard" | "deals" | "profile" | "admin" | "recruiting" | "assignments" | "team"
      >;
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

export function createRealtimeUrl(
  apiBaseUrl: string,
  path: "/realtime" | "/admin/realtime",
  params: Record<string, string>
): string {
  const url = new URL(apiBaseUrl);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.pathname = path;
  url.search = new URLSearchParams(params).toString();

  return url.toString();
}

export type RealtimeClientMessage = {
  type: "typing";
  conversationId: string;
};

import type {
  BrandDealApplicationReview,
  BrandDealOpportunity,
  NilPartnerVerification,
  PendingNilPartnerVerificationReview
} from "@victorylap/domain";
import { prisma } from "../db/client.js";
import { NotificationService } from "./notification-service.js";
import { realtimeService as sharedRealtimeService, RealtimeService } from "./realtime-service.js";

type BrandDealOpportunityInput = {
  brandName: string;
  campaignTitle: string;
  summary: string;
  compensation: string;
  deliverables: string;
  locationType: string;
  sportFocus: string;
  acceptedRoles: string[];
  applicationDeadline: string;
  verifiedOrganization?: string;
  complianceNotes?: string;
  disclosureRequired?: boolean;
  termsVersion?: string;
  complianceStatus?: "pending" | "missing_disclosure" | "flagged" | "approved";
};

type NilPartnerVerificationInput = {
  organizationName: string;
  title: string;
  website?: string;
  notes?: string;
};

function mapBrandDealOpportunity(opportunity: {
  id: string;
  brandName: string;
  campaignTitle: string;
  summary: string;
  compensation: string;
  deliverables: string;
  locationType: string;
  sportFocus: string;
  acceptedRoles: string[];
  applicationDeadline: Date;
  status: "open" | "paused" | "closed";
  complianceStatus: "pending" | "missing_disclosure" | "flagged" | "approved";
  complianceNotes: string | null;
  disclosureRequired: boolean;
  termsVersion: string | null;
  flagged: boolean;
  flagReason: string | null;
  verifiedOrganization: string | null;
  applications?: Array<{
    id: string;
    status:
      | "submitted"
      | "in_review"
      | "offered"
      | "accepted"
      | "delivering"
      | "proof_submitted"
      | "completed"
      | "paid"
      | "declined"
      | "withdrawn";
    complianceStatus: "pending" | "missing_disclosure" | "flagged" | "approved";
    paymentStatus: "not_applicable" | "pending" | "scheduled" | "paid" | "disputed";
    offerTermsVersion: string | null;
    athleteAcceptedTermsVersion: string | null;
    statusNotes: string | null;
    deliverableProofNote: string | null;
    deliverableProofFileName: string | null;
    acceptedAt: Date | null;
    completedAt: Date | null;
    paidAt: Date | null;
  }>;
}): BrandDealOpportunity {
  const currentApplication = opportunity.applications?.[0];

  return {
    id: opportunity.id,
    brandName: opportunity.brandName,
    campaignTitle: opportunity.campaignTitle,
    summary: opportunity.summary,
    compensation: opportunity.compensation,
    deliverables: opportunity.deliverables,
    locationType: opportunity.locationType,
    sportFocus: opportunity.sportFocus,
    acceptedRoles: opportunity.acceptedRoles,
    applicationDeadline: opportunity.applicationDeadline.toISOString(),
    status: opportunity.status,
    complianceStatus: opportunity.complianceStatus,
    complianceNotes: opportunity.complianceNotes ?? undefined,
    disclosureRequired: opportunity.disclosureRequired,
    termsVersion: opportunity.termsVersion ?? undefined,
    flagged: opportunity.flagged,
    flagReason: opportunity.flagReason ?? undefined,
    verifiedOrganization: opportunity.verifiedOrganization ?? undefined,
    applicationId: currentApplication?.id,
    applicationStatus: currentApplication?.status,
    applicationComplianceStatus: currentApplication?.complianceStatus,
    applicationPaymentStatus: currentApplication?.paymentStatus,
    applicationOfferTermsVersion: currentApplication?.offerTermsVersion ?? undefined,
    athleteAcceptedTermsVersion: currentApplication?.athleteAcceptedTermsVersion ?? undefined,
    applicationStatusNotes: currentApplication?.statusNotes ?? undefined,
    applicationDeliverableProofNote: currentApplication?.deliverableProofNote ?? undefined,
    applicationDeliverableProofFileName: currentApplication?.deliverableProofFileName ?? undefined,
    applicationAcceptedAt: currentApplication?.acceptedAt?.toISOString(),
    applicationCompletedAt: currentApplication?.completedAt?.toISOString(),
    applicationPaidAt: currentApplication?.paidAt?.toISOString()
  };
}

function mapNilPartnerVerification(verification: {
  id: string;
  userId: string;
  organizationName: string;
  title: string;
  website: string | null;
  status: "pending" | "verified" | "rejected";
  verifiedAt: Date | null;
  notes: string | null;
} | null): NilPartnerVerification | undefined {
  if (!verification) {
    return undefined;
  }

  return {
    id: verification.id,
    userId: verification.userId,
    organizationName: verification.organizationName,
    title: verification.title,
    website: verification.website ?? undefined,
    status: verification.status,
    verifiedAt: verification.verifiedAt?.toISOString(),
    notes: verification.notes ?? undefined
  };
}

function mapPendingNilPartnerVerificationReview(verification: {
  userId: string;
  organizationName: string;
  title: string;
  website: string | null;
  notes: string | null;
  updatedAt: Date;
  user: {
    displayName: string;
    email: string;
  };
}): PendingNilPartnerVerificationReview {
  return {
    userId: verification.userId,
    displayName: verification.user.displayName,
    email: verification.user.email,
    organizationName: verification.organizationName,
    title: verification.title,
    website: verification.website ?? undefined,
    notes: verification.notes ?? undefined,
    updatedAt: verification.updatedAt.toISOString()
  };
}

function mapBrandDealApplicationReview(application: {
  id: string;
  pitch: string;
  status:
    | "submitted"
    | "in_review"
    | "offered"
    | "accepted"
    | "delivering"
    | "proof_submitted"
    | "completed"
    | "paid"
    | "declined"
    | "withdrawn";
  complianceStatus: "pending" | "missing_disclosure" | "flagged" | "approved";
  paymentStatus: "not_applicable" | "pending" | "scheduled" | "paid" | "disputed";
  offerTermsVersion: string | null;
  athleteAcceptedTermsVersion: string | null;
  statusNotes: string | null;
  deliverableProofNote: string | null;
  deliverableProofUrl: string | null;
  deliverableProofFileName: string | null;
  deliverableProofMimeType: string | null;
  deliverableProofSizeBytes: number | null;
  acceptedAt: Date | null;
  declinedAt: Date | null;
  completedAt: Date | null;
  paidAt: Date | null;
  updatedAt: Date;
  user: {
    id: string;
    displayName: string;
    email: string;
  };
  opportunity: {
    id: string;
    brandName: string;
    campaignTitle: string;
  };
}): BrandDealApplicationReview {
  return {
    id: application.id,
    opportunityId: application.opportunity.id,
    opportunityTitle: application.opportunity.campaignTitle,
    brandName: application.opportunity.brandName,
    applicantUserId: application.user.id,
    applicantName: application.user.displayName,
    applicantEmail: application.user.email,
    pitch: application.pitch,
    status: application.status,
    complianceStatus: application.complianceStatus,
    paymentStatus: application.paymentStatus,
    offerTermsVersion: application.offerTermsVersion ?? undefined,
    athleteAcceptedTermsVersion: application.athleteAcceptedTermsVersion ?? undefined,
    statusNotes: application.statusNotes ?? undefined,
    deliverableProofNote: application.deliverableProofNote ?? undefined,
    deliverableProofUrl: application.deliverableProofUrl ?? undefined,
    deliverableProofFileName: application.deliverableProofFileName ?? undefined,
    deliverableProofMimeType: application.deliverableProofMimeType ?? undefined,
    deliverableProofSizeBytes: application.deliverableProofSizeBytes ?? undefined,
    acceptedAt: application.acceptedAt?.toISOString(),
    declinedAt: application.declinedAt?.toISOString(),
    completedAt: application.completedAt?.toISOString(),
    paidAt: application.paidAt?.toISOString(),
    updatedAt: application.updatedAt.toISOString()
  };
}

export class NilService {
  constructor(
    private readonly notificationService = new NotificationService(),
    private readonly realtimeService: RealtimeService = sharedRealtimeService
  ) {}

  async getPartnerVerification(userId: string): Promise<NilPartnerVerification | undefined> {
    const verification = await prisma.nilPartnerVerification.findUnique({
      where: { userId }
    });

    return mapNilPartnerVerification(verification);
  }

  async requestPartnerVerification(
    userId: string,
    input: NilPartnerVerificationInput
  ): Promise<NilPartnerVerification> {
    const existingVerification = await prisma.nilPartnerVerification.findUnique({
      where: { userId }
    });

    if (existingVerification?.status === "verified") {
      throw new Error("Verified deal partner profiles must be updated through support review.");
    }

    const verification = await prisma.nilPartnerVerification.upsert({
      where: { userId },
      update: {
        organizationName: input.organizationName,
        title: input.title,
        website: input.website,
        status: "pending",
        verifiedAt: null,
        notes: input.notes
      },
      create: {
        userId,
        organizationName: input.organizationName,
        title: input.title,
        website: input.website,
        status: "pending",
        notes: input.notes
      }
    });

    const pendingReview = await this.getPendingPartnerVerificationByUserId(userId);
    if (pendingReview) {
      this.realtimeService.upsertPendingNilPartnerVerification(pendingReview);
    }
    this.realtimeService.invalidateUsers([userId], ["profile", "deals"]);

    return mapNilPartnerVerification(verification)!;
  }

  async listPendingPartnerVerifications(): Promise<PendingNilPartnerVerificationReview[]> {
    const verifications = await prisma.nilPartnerVerification.findMany({
      where: {
        status: "pending"
      },
      include: {
        user: {
          select: {
            displayName: true,
            email: true
          }
        }
      },
      orderBy: [{ updatedAt: "desc" }]
    });

    return verifications.map(mapPendingNilPartnerVerificationReview);
  }

  async reviewPartnerVerification(
    userId: string,
    input: { status: "verified" | "rejected"; notes?: string }
  ): Promise<NilPartnerVerification> {
    const verification = await prisma.nilPartnerVerification.update({
      where: { userId },
      data: {
        status: input.status,
        notes: input.notes,
        verifiedAt: input.status === "verified" ? new Date() : null
      }
    });

    await this.notificationService.sendPushToUsers([userId], {
      title: "Deal partner verification updated",
      body:
        input.status === "verified"
          ? "Your NIL deal partner account is now verified."
          : "Your NIL deal partner verification request was reviewed.",
      data: {
        tab: "deals"
      }
    });

    this.realtimeService.invalidateUsers([userId], ["profile", "deals"]);
    this.realtimeService.removePendingNilPartnerVerification(userId);

    return mapNilPartnerVerification(verification)!;
  }

  async listOpportunitiesForUser(userId: string): Promise<BrandDealOpportunity[]> {
    const opportunities = await prisma.brandDealOpportunity.findMany({
      include: {
        applications: {
          where: { userId },
          select: {
            id: true,
            status: true,
            complianceStatus: true,
            paymentStatus: true,
            offerTermsVersion: true,
            athleteAcceptedTermsVersion: true,
            statusNotes: true,
            deliverableProofNote: true,
            deliverableProofFileName: true,
            acceptedAt: true,
            completedAt: true,
            paidAt: true
          }
        }
      },
      orderBy: [{ status: "asc" }, { applicationDeadline: "asc" }, { brandName: "asc" }]
    });

    return opportunities.map(mapBrandDealOpportunity);
  }

  async applyToOpportunity(
    userId: string,
    opportunityId: string,
    input: { pitch: string }
  ): Promise<BrandDealOpportunity> {
    const existingOpportunity = await prisma.brandDealOpportunity.findUniqueOrThrow({
      where: { id: opportunityId }
    });

    if (existingOpportunity.status !== "open") {
      throw new Error("This NIL deal is not currently accepting applications.");
    }

    if (existingOpportunity.flagged || existingOpportunity.complianceStatus === "flagged") {
      throw new Error("This NIL deal is currently flagged and cannot accept applications.");
    }

    const applicationRecord = await prisma.brandDealApplication.upsert({
      where: {
        opportunityId_userId: {
          opportunityId,
          userId
        }
      },
      update: {
        pitch: input.pitch,
        status: "submitted",
        statusNotes: null,
        declinedAt: null
      },
      create: {
        opportunityId,
        userId,
        pitch: input.pitch,
        status: "submitted",
        complianceStatus: existingOpportunity.disclosureRequired ? "pending" : "approved",
        paymentStatus: "not_applicable"
      }
    });

    const opportunity = await prisma.brandDealOpportunity.findUniqueOrThrow({
      where: { id: opportunityId },
      include: {
        applications: {
          where: { userId },
          select: {
            id: true,
            status: true,
            complianceStatus: true,
            paymentStatus: true,
            offerTermsVersion: true,
            athleteAcceptedTermsVersion: true,
            statusNotes: true,
            deliverableProofNote: true,
            deliverableProofFileName: true,
            acceptedAt: true,
            completedAt: true,
            paidAt: true
          }
        }
      }
    });

    if (opportunity.createdById) {
      await this.notificationService.sendPushToUsers([opportunity.createdById], {
        title: "New NIL application",
        body: `${opportunity.brandName} received a new athlete application.`,
        data: {
          tab: "deals"
        }
      });

      const organizerApplication = await this.getApplicationReviewById(applicationRecord.id);
      this.realtimeService.sendBrandDealApplicationToUser(opportunity.createdById, organizerApplication);
    }

    const applicantOpportunity = await this.getOpportunityForUser(userId, opportunityId);
    this.realtimeService.sendNilOpportunityToUser(userId, applicantOpportunity);

    return mapBrandDealOpportunity(opportunity);
  }

  async respondToApplication(
    userId: string,
    applicationId: string,
    input: { status: "accepted" | "declined" | "withdrawn" }
  ): Promise<BrandDealOpportunity> {
    const existingApplication = await prisma.brandDealApplication.findUnique({
      where: { id: applicationId },
      include: {
        opportunity: {
          select: {
            id: true,
            brandName: true,
            campaignTitle: true,
            createdById: true,
            termsVersion: true,
            disclosureRequired: true,
            complianceStatus: true,
            flagged: true
          }
        }
      }
    });

    if (!existingApplication || existingApplication.userId !== userId) {
      throw new Error("Only the athlete who applied to this deal can respond.");
    }

    if (input.status === "accepted" && existingApplication.status !== "offered") {
      throw new Error("You can only accept an active NIL offer.");
    }

    if (
      input.status === "accepted" &&
      existingApplication.opportunity.disclosureRequired &&
      existingApplication.opportunity.complianceStatus !== "approved"
    ) {
      throw new Error("This NIL deal cannot be accepted until disclosure and compliance review are approved.");
    }

    if (input.status === "accepted" && existingApplication.opportunity.flagged) {
      throw new Error("This NIL deal is currently flagged and cannot be accepted.");
    }

    const application = await prisma.brandDealApplication.update({
      where: { id: applicationId },
      data:
        input.status === "accepted"
          ? {
              status: "accepted",
              athleteAcceptedTermsVersion:
                existingApplication.offerTermsVersion ??
                existingApplication.opportunity.termsVersion ??
                "current",
              acceptedAt: new Date(),
              paymentStatus:
                existingApplication.paymentStatus === "not_applicable" ? "pending" : existingApplication.paymentStatus
            }
          : input.status === "declined"
            ? {
                status: "declined",
                declinedAt: new Date()
              }
            : {
                status: "withdrawn"
              },
      include: {
        opportunity: {
          select: {
            id: true,
            createdById: true,
            brandName: true,
            campaignTitle: true
          }
        }
      }
    });

    if (application.opportunity.createdById) {
      await this.notificationService.sendPushToUsers([application.opportunity.createdById], {
        title: "Athlete responded to NIL deal",
        body: `${application.opportunity.brandName} deal response: ${input.status.replaceAll("_", " ")}.`,
        data: {
          tab: "deals"
        }
      });

      const partnerView = await this.getApplicationReviewById(applicationId);
      this.realtimeService.sendBrandDealApplicationToUser(application.opportunity.createdById, partnerView);
    }

    const applicantOpportunity = await this.getOpportunityForUser(userId, application.opportunity.id);
    this.realtimeService.sendNilOpportunityToUser(userId, applicantOpportunity);

    return applicantOpportunity;
  }

  async submitApplicationProof(
    userId: string,
    applicationId: string,
    input: {
      note: string;
      fileUrl?: string;
      fileName?: string;
      mimeType?: string;
      sizeBytes?: number;
    }
  ): Promise<BrandDealOpportunity> {
    const existingApplication = await prisma.brandDealApplication.findUnique({
      where: { id: applicationId },
      include: {
        opportunity: {
          select: {
            id: true,
            brandName: true,
            createdById: true
          }
        }
      }
    });

    if (!existingApplication || existingApplication.userId !== userId) {
      throw new Error("Only the athlete assigned to this NIL deal can submit proof.");
    }

    if (!["accepted", "delivering", "proof_submitted", "completed"].includes(existingApplication.status)) {
      throw new Error("Proof can only be submitted after a NIL deal has been accepted.");
    }

    await prisma.brandDealApplication.update({
      where: { id: applicationId },
      data: {
        status: "proof_submitted",
        deliverableProofNote: input.note,
        deliverableProofUrl: input.fileUrl,
        deliverableProofFileName: input.fileName,
        deliverableProofMimeType: input.mimeType,
        deliverableProofSizeBytes: input.sizeBytes,
        statusNotes: input.fileName ? `Proof submitted: ${input.fileName}` : "Proof submitted for review."
      }
    });

    if (existingApplication.opportunity.createdById) {
      await this.notificationService.sendPushToUsers([existingApplication.opportunity.createdById], {
        title: "NIL proof submitted",
        body: `${existingApplication.opportunity.brandName} has a new proof submission to review.`,
        data: {
          tab: "deals"
        }
      });

      const partnerView = await this.getApplicationReviewById(applicationId);
      this.realtimeService.sendBrandDealApplicationToUser(existingApplication.opportunity.createdById, partnerView);
    }

    const applicantOpportunity = await this.getOpportunityForUser(userId, existingApplication.opportunity.id);
    this.realtimeService.sendNilOpportunityToUser(userId, applicantOpportunity);

    return applicantOpportunity;
  }

  async createOpportunityForPartner(
    userId: string,
    input: BrandDealOpportunityInput
  ): Promise<BrandDealOpportunity> {
    const verification = await this.assertVerifiedPartner(userId);

    const opportunity = await this.createOpportunity(input, {
      createdById: userId,
      verifiedOrganization: input.verifiedOrganization ?? verification.organizationName
    });

    this.realtimeService.broadcastNilOpportunity(opportunity);

    return opportunity;
  }

  async createOpportunityByAdmin(input: BrandDealOpportunityInput): Promise<BrandDealOpportunity> {
    const opportunity = await this.createOpportunity(input, {
      createdById: undefined,
      verifiedOrganization: input.verifiedOrganization
    });

    this.realtimeService.broadcastNilOpportunity(opportunity);

    return opportunity;
  }

  async listApplicationsForPartner(userId: string): Promise<BrandDealApplicationReview[]> {
    await this.assertVerifiedPartner(userId);

    const applications = await prisma.brandDealApplication.findMany({
      where: {
        opportunity: {
          createdById: userId
        }
      },
      include: {
        user: {
          select: {
            id: true,
            displayName: true,
            email: true
          }
        },
        opportunity: {
          select: {
            id: true,
            brandName: true,
            campaignTitle: true
          }
        }
      },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }]
    });

    return applications.map(mapBrandDealApplicationReview);
  }

  async reviewApplication(
    userId: string,
    applicationId: string,
    input: {
      status: "in_review" | "offered" | "delivering" | "completed" | "paid" | "declined";
      notes?: string;
    }
  ): Promise<BrandDealApplicationReview> {
    await this.assertVerifiedPartner(userId);

    const existingApplication = await prisma.brandDealApplication.findUnique({
      where: { id: applicationId },
      include: {
        opportunity: {
          select: {
            id: true,
            createdById: true,
            brandName: true,
            campaignTitle: true,
            termsVersion: true,
            disclosureRequired: true,
            complianceStatus: true,
            flagged: true
          }
        }
      }
    });

    if (!existingApplication || existingApplication.opportunity.createdById !== userId) {
      throw new Error("Only the verified deal partner that owns this opportunity can review applications.");
    }

    if (input.status === "offered") {
      if (existingApplication.opportunity.flagged) {
        throw new Error("Flagged NIL deals cannot be offered until the issue is resolved.");
      }

      if (
        existingApplication.opportunity.disclosureRequired &&
        existingApplication.opportunity.complianceStatus !== "approved"
      ) {
        throw new Error("Disclosure and compliance approval are required before extending an NIL offer.");
      }

      if (!existingApplication.opportunity.termsVersion) {
        throw new Error("A terms version is required before sending an NIL offer.");
      }
    }

    if (input.status === "delivering" && !["accepted", "proof_submitted"].includes(existingApplication.status)) {
      throw new Error("A deal must be accepted before it can move into delivery.");
    }

    if (
      input.status === "completed" &&
      !(
        existingApplication.deliverableProofNote ||
        existingApplication.deliverableProofUrl ||
        existingApplication.deliverableProofFileName
      )
    ) {
      throw new Error("Proof or a deliverable note is required before marking a NIL deal completed.");
    }

    if (input.status === "paid" && existingApplication.status !== "completed") {
      throw new Error("A NIL deal must be completed before it can be marked paid.");
    }

    const updateData =
      input.status === "offered"
        ? {
            status: "offered" as const,
            offerTermsVersion: existingApplication.opportunity.termsVersion ?? existingApplication.offerTermsVersion ?? "v1",
            paymentStatus:
              existingApplication.paymentStatus === "not_applicable" ? ("pending" as const) : existingApplication.paymentStatus,
            statusNotes: input.notes
          }
        : input.status === "completed"
          ? {
              status: "completed" as const,
              completedAt: existingApplication.completedAt ?? new Date(),
              statusNotes: input.notes
            }
          : input.status === "paid"
            ? {
                status: "paid" as const,
                paymentStatus: "paid" as const,
                completedAt: existingApplication.completedAt ?? new Date(),
                paidAt: new Date(),
                statusNotes: input.notes
              }
            : input.status === "declined"
              ? {
                  status: "declined" as const,
                  declinedAt: new Date(),
                  statusNotes: input.notes
                }
              : {
                  status: input.status,
                  statusNotes: input.notes
                };

    const application = await prisma.brandDealApplication.update({
      where: { id: applicationId },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            displayName: true,
            email: true
          }
        },
        opportunity: {
          select: {
            id: true,
            brandName: true,
            campaignTitle: true
          }
        }
      }
    });

    await this.notificationService.sendPushToUsers([application.user.id], {
      title: "NIL deal updated",
      body: `${application.opportunity.brandName} marked your deal ${input.status.replaceAll("_", " ")}.`,
      data: {
        tab: "deals"
      }
    });

    this.realtimeService.sendBrandDealApplicationToUser(userId, mapBrandDealApplicationReview(application));
    const applicantOpportunity = await this.getOpportunityForUser(application.user.id, application.opportunity.id);
    this.realtimeService.sendNilOpportunityToUser(application.user.id, applicantOpportunity);

    return mapBrandDealApplicationReview(application);
  }

  private async createOpportunity(
    input: BrandDealOpportunityInput,
    options: { createdById?: string; verifiedOrganization?: string }
  ): Promise<BrandDealOpportunity> {
    const opportunity = await prisma.brandDealOpportunity.create({
      data: {
        createdById: options.createdById,
        brandName: input.brandName,
        campaignTitle: input.campaignTitle,
        summary: input.summary,
        compensation: input.compensation,
        deliverables: input.deliverables,
        locationType: input.locationType,
        sportFocus: input.sportFocus,
        acceptedRoles: input.acceptedRoles,
        applicationDeadline: new Date(input.applicationDeadline),
        status: "open",
        complianceStatus: input.complianceStatus ?? "pending",
        complianceNotes: input.complianceNotes,
        disclosureRequired: input.disclosureRequired ?? true,
        termsVersion: input.termsVersion,
        flagged: false,
        verifiedOrganization: options.verifiedOrganization
      },
      include: {
        applications: {
          select: {
            id: true,
            status: true,
            complianceStatus: true,
            paymentStatus: true,
            offerTermsVersion: true,
            athleteAcceptedTermsVersion: true,
            statusNotes: true,
            deliverableProofNote: true,
            deliverableProofFileName: true,
            acceptedAt: true,
            completedAt: true,
            paidAt: true
          }
        }
      }
    });

    return mapBrandDealOpportunity(opportunity);
  }

  private async assertVerifiedPartner(userId: string): Promise<{
    organizationName: string;
  }> {
    const verification = await prisma.nilPartnerVerification.findUnique({
      where: { userId }
    });

    if (!verification || verification.status !== "verified") {
      throw new Error("This action requires a verified NIL deal partner account.");
    }

    return {
      organizationName: verification.organizationName
    };
  }

  private async getPendingPartnerVerificationByUserId(
    userId: string
  ): Promise<PendingNilPartnerVerificationReview | null> {
    const verification = await prisma.nilPartnerVerification.findFirst({
      where: {
        userId,
        status: "pending"
      },
      include: {
        user: {
          select: {
            displayName: true,
            email: true
          }
        }
      }
    });

    return verification ? mapPendingNilPartnerVerificationReview(verification) : null;
  }

  private async getApplicationReviewById(applicationId: string): Promise<BrandDealApplicationReview> {
    const application = await prisma.brandDealApplication.findUniqueOrThrow({
      where: {
        id: applicationId
      },
      include: {
        user: {
          select: {
            id: true,
            displayName: true,
            email: true
          }
        },
        opportunity: {
          select: {
            id: true,
            brandName: true,
            campaignTitle: true
          }
        }
      }
    });

    return mapBrandDealApplicationReview(application);
  }

  private async getOpportunityForUser(userId: string, opportunityId: string): Promise<BrandDealOpportunity> {
    const opportunity = await prisma.brandDealOpportunity.findUniqueOrThrow({
      where: {
        id: opportunityId
      },
      include: {
        applications: {
          where: {
            userId
          },
          select: {
            id: true,
            status: true,
            complianceStatus: true,
            paymentStatus: true,
            offerTermsVersion: true,
            athleteAcceptedTermsVersion: true,
            statusNotes: true,
            deliverableProofNote: true,
            deliverableProofFileName: true,
            acceptedAt: true,
            completedAt: true,
            paidAt: true
          }
        }
      }
    });

    return mapBrandDealOpportunity(opportunity);
  }
}

import "../env.js";
import { Prisma } from "@prisma/client";
import { prisma } from "../db/client.js";
import { buildProgramCanonicalKey, buildProgramSearchDocument } from "../lib/program-catalog.js";
import {
  seedActivities,
  seedAssignmentSubmissions,
  seedAssignments,
  seedBrandDealApplications,
  seedBrandDealOpportunities,
  seedBookmarks,
  seedChatConversations,
  seedChatMessages,
  seedChatParticipants,
  seedClubs,
  seedCoachVerifications,
  seedCollegePrograms,
  seedContentReports,
  seedEvents,
  seedMemberships,
  seedNilPartnerVerifications,
  seedPersonalBests,
  seedProgramMemberMarks,
  seedProgramMemberProfiles,
  seedProgramReviews,
  seedRecruitingStandards,
  seedSocialPosts,
  seedUploads,
  seedUsers,
  seedVitals
} from "../data/seed-data.js";

async function seed() {
  const seededProgramIdMap = new Map<string, string>();

  for (const user of seedUsers) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: {
        displayName: user.displayName,
        homeCity: user.homeCity,
        isAdmin: user.isAdmin,
        shareOnlineStatus: user.shareOnlineStatus,
        weeklyMileageTarget: user.weeklyMileageTarget,
        preferredPaceMin: user.preferredPaceMinPerMile[0],
        preferredPaceMax: user.preferredPaceMinPerMile[1],
        experienceLevel: user.experienceLevel,
        preferredDistancesKm: user.preferredDistancesKm
      },
      create: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        homeCity: user.homeCity,
        isAdmin: user.isAdmin,
        shareOnlineStatus: user.shareOnlineStatus,
        weeklyMileageTarget: user.weeklyMileageTarget,
        preferredPaceMin: user.preferredPaceMinPerMile[0],
        preferredPaceMax: user.preferredPaceMinPerMile[1],
        experienceLevel: user.experienceLevel,
        preferredDistancesKm: user.preferredDistancesKm
      }
    });
  }

  for (const club of seedClubs) {
    await prisma.club.upsert({
      where: { id: club.id },
      update: {
        ownerId: club.ownerId,
        name: club.name,
        description: club.description,
        city: club.city,
        latitude: club.latitude,
        longitude: club.longitude,
        skillBand: club.skillBand,
        paceMin: club.typicalPaceMinPerMile[0],
        paceMax: club.typicalPaceMinPerMile[1],
        weeklyMileageMin: club.weeklyMileageBand[0],
        weeklyMileageMax: club.weeklyMileageBand[1],
        visibility: club.visibility
      },
      create: {
        id: club.id,
        ownerId: club.ownerId,
        name: club.name,
        description: club.description,
        city: club.city,
        latitude: club.latitude,
        longitude: club.longitude,
        skillBand: club.skillBand,
        paceMin: club.typicalPaceMinPerMile[0],
        paceMax: club.typicalPaceMinPerMile[1],
        weeklyMileageMin: club.weeklyMileageBand[0],
        weeklyMileageMax: club.weeklyMileageBand[1],
        visibility: club.visibility
      }
    });
  }

  for (const membership of seedMemberships) {
    await prisma.clubMembership.upsert({
      where: {
        clubId_userId: {
          clubId: membership.clubId,
          userId: membership.userId
        }
      },
      update: {
        role: membership.role
      },
      create: {
        clubId: membership.clubId,
        userId: membership.userId,
        role: membership.role
      }
    });
  }

  for (const event of seedEvents) {
    await prisma.event.upsert({
      where: { id: event.id },
      update: {
        clubId: event.clubId,
        title: event.title,
        scheduledAt: new Date(event.scheduledAt),
        distanceKm: event.distanceKm,
        surface: event.surface,
        capacity: event.capacity
      },
      create: {
        id: event.id,
        clubId: event.clubId,
        title: event.title,
        scheduledAt: new Date(event.scheduledAt),
        distanceKm: event.distanceKm,
        surface: event.surface,
        capacity: event.capacity
      }
    });
  }

  for (const vitals of seedVitals) {
    await prisma.athleteVitals.upsert({
      where: { userId: vitals.userId },
      update: {
        restingHeartRate: vitals.restingHeartRate,
        maxHeartRate: vitals.maxHeartRate,
        sleepHours: vitals.sleepHours,
        hydrationLiters: vitals.hydrationLiters,
        sorenessLevel: vitals.sorenessLevel,
        stressLevel: vitals.stressLevel,
        injuryStatus: vitals.injuryStatus,
        capturedAt: new Date()
      },
      create: {
        userId: vitals.userId,
        restingHeartRate: vitals.restingHeartRate,
        maxHeartRate: vitals.maxHeartRate,
        sleepHours: vitals.sleepHours,
        hydrationLiters: vitals.hydrationLiters,
        sorenessLevel: vitals.sorenessLevel,
        stressLevel: vitals.stressLevel,
        injuryStatus: vitals.injuryStatus,
        capturedAt: new Date()
      }
    });
  }

  for (const activity of seedActivities) {
    await prisma.activity.upsert({
      where: {
        provider_providerActivityId_userId: {
          provider: activity.provider,
          providerActivityId: activity.providerActivityId,
          userId: activity.userId
        }
      },
      update: {
        title: activity.title,
        startedAt: new Date(activity.startedAt),
        distanceMeters: activity.distanceMeters,
        movingTimeSeconds: activity.movingTimeSeconds,
        elapsedTimeSeconds: activity.elapsedTimeSeconds,
        elevationGainMeters: activity.elevationGainMeters,
        averageHeartRate: activity.averageHeartRate,
        averagePaceSecondsPerKm: activity.averagePaceSecondsPerKm,
        sportType: activity.sportType,
        visibility: activity.visibility,
        sourcePayloadJson: activity.sourcePayloadJson as Prisma.InputJsonValue
      },
      create: {
        id: activity.id,
        userId: activity.userId,
        provider: activity.provider,
        providerActivityId: activity.providerActivityId,
        title: activity.title,
        startedAt: new Date(activity.startedAt),
        distanceMeters: activity.distanceMeters,
        movingTimeSeconds: activity.movingTimeSeconds,
        elapsedTimeSeconds: activity.elapsedTimeSeconds,
        elevationGainMeters: activity.elevationGainMeters,
        averageHeartRate: activity.averageHeartRate,
        averagePaceSecondsPerKm: activity.averagePaceSecondsPerKm,
        sportType: activity.sportType,
        visibility: activity.visibility,
        sourcePayloadJson: activity.sourcePayloadJson as Prisma.InputJsonValue
      }
    });
  }

  for (const assignment of seedAssignments) {
    await prisma.coachAssignment.upsert({
      where: { id: assignment.id },
      update: {
        clubId: assignment.clubId,
        title: assignment.title,
        description: assignment.description,
        dueAt: new Date(assignment.dueAt),
        type: assignment.type,
        kind: assignment.kind,
        externalUrl: assignment.externalUrl,
        coachName: assignment.coachName
      },
      create: {
        id: assignment.id,
        clubId: assignment.clubId,
        title: assignment.title,
        description: assignment.description,
        dueAt: new Date(assignment.dueAt),
        type: assignment.type,
        kind: assignment.kind,
        externalUrl: assignment.externalUrl,
        coachName: assignment.coachName
      }
    });
  }

  for (const submission of seedAssignmentSubmissions) {
    await prisma.assignmentSubmission.upsert({
      where: {
        assignmentId_athleteId: {
          assignmentId: submission.assignmentId,
          athleteId: submission.athleteId
        }
      },
      update: {
        notes: submission.notes,
        status: submission.status,
        submittedAt: submission.submittedAt ? new Date(submission.submittedAt) : null
      },
      create: {
        id: submission.id,
        assignmentId: submission.assignmentId,
        athleteId: submission.athleteId,
        notes: submission.notes,
        status: submission.status,
        submittedAt: submission.submittedAt ? new Date(submission.submittedAt) : null
      }
    });
  }

  for (const upload of seedUploads) {
    await prisma.assignmentUpload.upsert({
      where: { id: upload.id },
      update: {
        submissionId: upload.submissionId,
        athleteId: upload.athleteId,
        fileName: upload.fileName,
        fileUrl: upload.fileUrl,
        kind: upload.kind,
        status: upload.status,
        uploadedAt: new Date(upload.uploadedAt)
      },
      create: {
        id: upload.id,
        submissionId: upload.submissionId,
        athleteId: upload.athleteId,
        fileName: upload.fileName,
        fileUrl: upload.fileUrl,
        kind: upload.kind,
        status: upload.status,
        uploadedAt: new Date(upload.uploadedAt)
      }
    });
  }

  for (const post of seedSocialPosts) {
    await prisma.socialPost.upsert({
      where: { id: post.id },
      update: {
        authorId: post.authorId,
        clubId: post.clubId,
        content: post.content,
        highlightedResult: post.highlightedResult,
        tags: post.tags,
        visibility: post.visibility,
        likeCount: post.likeCount,
        commentCount: post.commentCount,
        createdAt: new Date(post.createdAt)
      },
      create: {
        id: post.id,
        authorId: post.authorId,
        clubId: post.clubId,
        content: post.content,
        highlightedResult: post.highlightedResult,
        tags: post.tags,
        visibility: post.visibility,
        likeCount: post.likeCount,
        commentCount: post.commentCount,
        createdAt: new Date(post.createdAt)
      }
    });
  }

  for (const program of seedCollegePrograms) {
    const canonicalKey = buildProgramCanonicalKey({
      schoolName: program.schoolName,
      level: program.level,
      division: program.division,
      state: program.state
    });
    const existingProgram =
      (await prisma.collegeProgram.findUnique({
        where: { canonicalKey },
        select: { id: true }
      })) ??
      (await prisma.collegeProgram.findUnique({
        where: { id: program.id },
        select: { id: true }
      }));

    const upsertedProgram = await prisma.collegeProgram.upsert({
      where: existingProgram ? { id: existingProgram.id } : { canonicalKey },
      update: {
        schoolName: program.schoolName,
        level: program.level,
        division: program.division,
        city: program.city,
        state: program.state,
        conference: program.conference,
        website: program.website,
        coachContactName: program.coachContactName,
        coachContactEmail: program.coachContactEmail,
        coachStaffJson: program.coachStaff ?? Prisma.JsonNull,
        admissionsContactEmail: program.admissionsContactEmail,
        crossCountryFocus: program.crossCountryFocus,
        cultureNote: program.cultureNote,
        rosterSize: program.rosterSize,
        verificationStatus: program.verificationStatus,
        sourceCoachId: program.sourceCoachId,
        sourceOrganization: program.sourceOrganization,
        catalogSource: program.catalogSource,
        catalogSourceId: program.catalogSourceId,
        canonicalKey,
        searchDocument: buildProgramSearchDocument({
          schoolName: program.schoolName,
          city: program.city,
          state: program.state,
          conference: program.conference,
          crossCountryFocus: program.crossCountryFocus,
          cultureNote: program.cultureNote,
          coachContactName: program.coachContactName,
          sourceOrganization: program.sourceOrganization,
          standards: seedRecruitingStandards
            .filter((standard) => standard.programId === program.id)
            .map((standard) => ({ eventName: standard.eventName, mark: standard.mark }))
        }),
        lastImportedAt: new Date(),
        lastSourceUpdatedAt: program.lastSourceUpdatedAt ? new Date(program.lastSourceUpdatedAt) : null
      },
        create: {
        id: existingProgram?.id ?? program.id,
        schoolName: program.schoolName,
        level: program.level,
        division: program.division,
        city: program.city,
        state: program.state,
        conference: program.conference,
        website: program.website,
        coachContactName: program.coachContactName,
        coachContactEmail: program.coachContactEmail,
        coachStaffJson: program.coachStaff ?? Prisma.JsonNull,
        admissionsContactEmail: program.admissionsContactEmail,
        crossCountryFocus: program.crossCountryFocus,
        cultureNote: program.cultureNote,
        rosterSize: program.rosterSize,
        verificationStatus: program.verificationStatus,
        sourceCoachId: program.sourceCoachId,
        sourceOrganization: program.sourceOrganization,
        catalogSource: program.catalogSource,
        catalogSourceId: program.catalogSourceId,
        canonicalKey,
        searchDocument: buildProgramSearchDocument({
          schoolName: program.schoolName,
          city: program.city,
          state: program.state,
          conference: program.conference,
          crossCountryFocus: program.crossCountryFocus,
          cultureNote: program.cultureNote,
          coachContactName: program.coachContactName,
          sourceOrganization: program.sourceOrganization,
          standards: seedRecruitingStandards
            .filter((standard) => standard.programId === program.id)
            .map((standard) => ({ eventName: standard.eventName, mark: standard.mark }))
        }),
        lastImportedAt: new Date(),
        lastSourceUpdatedAt: program.lastSourceUpdatedAt ? new Date(program.lastSourceUpdatedAt) : null
      },
      select: {
        id: true
      }
    });

    seededProgramIdMap.set(program.id, upsertedProgram.id);
  }

  for (const standard of seedRecruitingStandards) {
    const programId = seededProgramIdMap.get(standard.programId) ?? standard.programId;
    await prisma.recruitingStandard.upsert({
      where: { id: standard.id },
      update: {
        programId,
        eventName: standard.eventName,
        mark: standard.mark,
        category: standard.category
      },
      create: {
        id: standard.id,
        programId,
        eventName: standard.eventName,
        mark: standard.mark,
        category: standard.category
      }
    });
  }

  for (const memberProfile of seedProgramMemberProfiles) {
    const programId = seededProgramIdMap.get(memberProfile.programId) ?? memberProfile.programId;
    await prisma.programMemberProfile.upsert({
      where: { id: memberProfile.id },
      update: {
        programId,
        displayName: memberProfile.displayName,
        classYear: memberProfile.classYear,
        hometown: memberProfile.hometown,
        eventFocus: memberProfile.eventFocus,
        objectiveSummary: memberProfile.objectiveSummary,
        isCurrentMember: memberProfile.isCurrentMember ?? true,
        claimedByUserId: memberProfile.claimedByUserId,
        favoriteMovie: memberProfile.favoriteMovie,
        favoriteAthlete: memberProfile.favoriteAthlete,
        personalNote: memberProfile.personalNote
      },
      create: {
        id: memberProfile.id,
        programId,
        displayName: memberProfile.displayName,
        classYear: memberProfile.classYear,
        hometown: memberProfile.hometown,
        eventFocus: memberProfile.eventFocus,
        objectiveSummary: memberProfile.objectiveSummary,
        isCurrentMember: memberProfile.isCurrentMember ?? true,
        claimedByUserId: memberProfile.claimedByUserId,
        favoriteMovie: memberProfile.favoriteMovie,
        favoriteAthlete: memberProfile.favoriteAthlete,
        personalNote: memberProfile.personalNote
      }
    });
  }

  for (const mark of seedProgramMemberMarks) {
    await prisma.programMemberMark.upsert({
      where: {
        memberProfileId_eventName_sourceType: {
          memberProfileId: mark.memberProfileId,
          eventName: mark.eventName,
          sourceType: "external_import"
        }
      },
      update: {
        mark: mark.mark,
        sourceType: "external_import",
        sourceLabel: "Seed data",
        importedAt: new Date()
      },
      create: {
        id: mark.id,
        memberProfileId: mark.memberProfileId,
        eventName: mark.eventName,
        mark: mark.mark,
        sourceType: "external_import",
        sourceLabel: "Seed data",
        importedAt: new Date()
      }
    });
  }

  for (const review of seedProgramReviews) {
    const programId = seededProgramIdMap.get(review.programId) ?? review.programId;
    await prisma.programReview.upsert({
      where: {
        programId_authorUserId: {
          programId,
          authorUserId: review.authorUserId
        }
      },
      update: {
        rating: review.rating,
        body: review.body,
        anonymous: review.anonymous ?? false
      },
        create: {
          id: review.id,
          programId,
          authorUserId: review.authorUserId,
        rating: review.rating,
        body: review.body,
        anonymous: review.anonymous ?? false
      }
    });
  }

  for (const bookmark of seedBookmarks) {
    const programId = seededProgramIdMap.get(bookmark.programId) ?? bookmark.programId;
    await prisma.recruitingBookmark.upsert({
      where: {
        userId_programId: {
          userId: bookmark.userId,
          programId
        }
      },
      update: {},
      create: {
        userId: bookmark.userId,
        programId
      }
    });
  }

  for (const verification of seedCoachVerifications) {
    await prisma.coachVerification.upsert({
      where: { userId: verification.userId },
      update: {
        organizationName: verification.organizationName,
        level: verification.level,
        title: verification.title,
        status: verification.status,
        verifiedAt: verification.verifiedAt ? new Date(verification.verifiedAt) : null,
        notes: verification.notes
      },
      create: {
        id: verification.id,
        userId: verification.userId,
        organizationName: verification.organizationName,
        level: verification.level,
        title: verification.title,
        status: verification.status,
        verifiedAt: verification.verifiedAt ? new Date(verification.verifiedAt) : null,
        notes: verification.notes
      }
    });
  }

  for (const verification of seedNilPartnerVerifications) {
    await prisma.nilPartnerVerification.upsert({
      where: { userId: verification.userId },
      update: {
        organizationName: verification.organizationName,
        title: verification.title,
        website: verification.website,
        status: verification.status,
        verifiedAt: verification.verifiedAt ? new Date(verification.verifiedAt) : null,
        notes: verification.notes
      },
      create: {
        id: verification.id,
        userId: verification.userId,
        organizationName: verification.organizationName,
        title: verification.title,
        website: verification.website,
        status: verification.status,
        verifiedAt: verification.verifiedAt ? new Date(verification.verifiedAt) : null,
        notes: verification.notes
      }
    });
  }

  for (const personalBest of seedPersonalBests) {
    await prisma.personalBest.upsert({
      where: { id: personalBest.id },
      update: {
        userId: personalBest.userId,
        eventName: personalBest.eventName,
        mark: personalBest.mark,
        season: personalBest.season,
        status: personalBest.status,
        verifiedById: personalBest.verifiedById,
        sourceNote: personalBest.sourceNote
      },
      create: {
        id: personalBest.id,
        userId: personalBest.userId,
        eventName: personalBest.eventName,
        mark: personalBest.mark,
        season: personalBest.season,
        status: personalBest.status,
        verifiedById: personalBest.verifiedById,
        sourceNote: personalBest.sourceNote
      }
    });
  }

  for (const conversation of seedChatConversations) {
    await prisma.chatConversation.upsert({
      where: { id: conversation.id },
      update: {
        title: conversation.title,
        type: conversation.type,
        clubId: conversation.clubId,
        createdById: conversation.createdById
      },
      create: {
        id: conversation.id,
        title: conversation.title,
        type: conversation.type,
        clubId: conversation.clubId,
        createdById: conversation.createdById
      }
    });
  }

  for (const participant of seedChatParticipants) {
    await prisma.chatParticipant.upsert({
      where: {
        conversationId_userId: {
          conversationId: participant.conversationId,
          userId: participant.userId
        }
      },
      update: {
        role: participant.role,
        lastReadAt: participant.lastReadAt ? new Date(participant.lastReadAt) : new Date()
      },
      create: {
        conversationId: participant.conversationId,
        userId: participant.userId,
        role: participant.role,
        lastReadAt: participant.lastReadAt ? new Date(participant.lastReadAt) : new Date()
      }
    });
  }

  for (const message of seedChatMessages) {
    await prisma.chatMessage.upsert({
      where: { id: message.id },
      update: {
        conversationId: message.conversationId,
        senderId: message.senderId,
        body: message.body,
        createdAt: new Date(message.createdAt)
      },
      create: {
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        body: message.body,
        createdAt: new Date(message.createdAt)
      }
    });
  }

  const latestMessageTimestamps = new Map<string, Date>();
  for (const message of seedChatMessages) {
    const createdAt = new Date(message.createdAt);
    const existingTimestamp = latestMessageTimestamps.get(message.conversationId);
    if (!existingTimestamp || createdAt > existingTimestamp) {
      latestMessageTimestamps.set(message.conversationId, createdAt);
    }
  }

  for (const [conversationId, updatedAt] of latestMessageTimestamps.entries()) {
    await prisma.chatConversation.update({
      where: { id: conversationId },
      data: { updatedAt }
    });
  }

  for (const opportunity of seedBrandDealOpportunities) {
    await prisma.brandDealOpportunity.upsert({
      where: { id: opportunity.id },
      update: {
        createdById: opportunity.createdById,
        brandName: opportunity.brandName,
        campaignTitle: opportunity.campaignTitle,
        summary: opportunity.summary,
        compensation: opportunity.compensation,
        deliverables: opportunity.deliverables,
        locationType: opportunity.locationType,
        sportFocus: opportunity.sportFocus,
        acceptedRoles: opportunity.acceptedRoles,
        applicationDeadline: new Date(opportunity.applicationDeadline),
        status: opportunity.status,
        complianceStatus: opportunity.complianceStatus,
        complianceNotes: opportunity.complianceNotes,
        disclosureRequired: opportunity.disclosureRequired,
        termsVersion: opportunity.termsVersion,
        flagged: opportunity.flagged ?? false,
        flagReason: opportunity.flagReason,
        verifiedOrganization: opportunity.verifiedOrganization
      },
      create: {
        id: opportunity.id,
        createdById: opportunity.createdById,
        brandName: opportunity.brandName,
        campaignTitle: opportunity.campaignTitle,
        summary: opportunity.summary,
        compensation: opportunity.compensation,
        deliverables: opportunity.deliverables,
        locationType: opportunity.locationType,
        sportFocus: opportunity.sportFocus,
        acceptedRoles: opportunity.acceptedRoles,
        applicationDeadline: new Date(opportunity.applicationDeadline),
        status: opportunity.status,
        complianceStatus: opportunity.complianceStatus,
        complianceNotes: opportunity.complianceNotes,
        disclosureRequired: opportunity.disclosureRequired,
        termsVersion: opportunity.termsVersion,
        flagged: opportunity.flagged ?? false,
        flagReason: opportunity.flagReason,
        verifiedOrganization: opportunity.verifiedOrganization
      }
    });
  }

  for (const application of seedBrandDealApplications) {
    await prisma.brandDealApplication.upsert({
      where: {
        opportunityId_userId: {
          opportunityId: application.opportunityId,
          userId: application.userId
        }
      },
      update: {
        pitch: application.pitch,
        status: application.status,
        complianceStatus: application.complianceStatus,
        paymentStatus: application.paymentStatus,
        offerTermsVersion: application.offerTermsVersion,
        athleteAcceptedTermsVersion: application.athleteAcceptedTermsVersion,
        statusNotes: application.statusNotes,
        deliverableProofNote: application.deliverableProofNote,
        deliverableProofUrl: application.deliverableProofUrl,
        deliverableProofFileName: application.deliverableProofFileName,
        deliverableProofMimeType: application.deliverableProofMimeType,
        deliverableProofSizeBytes: application.deliverableProofSizeBytes,
        acceptedAt: application.acceptedAt ? new Date(application.acceptedAt) : null,
        declinedAt: application.declinedAt ? new Date(application.declinedAt) : null,
        completedAt: application.completedAt ? new Date(application.completedAt) : null,
        paidAt: application.paidAt ? new Date(application.paidAt) : null
      },
      create: {
        id: application.id,
        opportunityId: application.opportunityId,
        userId: application.userId,
        pitch: application.pitch,
        status: application.status,
        complianceStatus: application.complianceStatus,
        paymentStatus: application.paymentStatus,
        offerTermsVersion: application.offerTermsVersion,
        athleteAcceptedTermsVersion: application.athleteAcceptedTermsVersion,
        statusNotes: application.statusNotes,
        deliverableProofNote: application.deliverableProofNote,
        deliverableProofUrl: application.deliverableProofUrl,
        deliverableProofFileName: application.deliverableProofFileName,
        deliverableProofMimeType: application.deliverableProofMimeType,
        deliverableProofSizeBytes: application.deliverableProofSizeBytes,
        acceptedAt: application.acceptedAt ? new Date(application.acceptedAt) : null,
        declinedAt: application.declinedAt ? new Date(application.declinedAt) : null,
        completedAt: application.completedAt ? new Date(application.completedAt) : null,
        paidAt: application.paidAt ? new Date(application.paidAt) : null
      }
    });
  }

  for (const report of seedContentReports) {
    await prisma.contentReport.upsert({
      where: { id: report.id },
      update: {
        reporterUserId: report.reporterUserId,
        targetType: report.targetType,
        targetId: report.targetId,
        reason: report.reason,
        details: report.details,
        status: report.status
      },
      create: {
        id: report.id,
        reporterUserId: report.reporterUserId,
        targetType: report.targetType,
        targetId: report.targetId,
        reason: report.reason,
        details: report.details,
        status: report.status
      }
    });
  }
}

seed()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

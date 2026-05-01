export function buildSampleSessionOverlay(activeUser) {
    const selectedClubId = "sample-club-victory-lap";
    const coachId = "sample-coach-1";
    const teammateId = "sample-athlete-1";
    const recruitId = "sample-athlete-2";
    const partnerId = "sample-partner-1";
    const now = "2026-04-10T09:00:00.000Z";
    const personalBests = [
        {
            id: "pb-1",
            userId: activeUser.id,
            eventName: "800m",
            mark: "2:11.42",
            season: "2026",
            status: "verified",
            verifiedByName: "Coach Lauren Floris",
            sourceNote: "TFRRS result",
            updatedAt: now
        },
        {
            id: "pb-2",
            userId: activeUser.id,
            eventName: "1500m",
            mark: "4:11.20",
            season: "2026",
            status: "verified",
            verifiedByName: "Coach Lauren Floris",
            sourceNote: "Meet result",
            updatedAt: now
        },
        {
            id: "pb-3",
            userId: activeUser.id,
            eventName: "5K",
            mark: "15:08",
            season: "2025",
            status: "verified",
            verifiedByName: "Victory Lap Sync",
            sourceNote: "Official XC results",
            updatedAt: now
        }
    ];
    const clubs = [
        {
            id: selectedClubId,
            ownerId: coachId,
            name: "Victory Lap Performance",
            description: "Sample organization for end-to-end testing across training, recruiting, and chat.",
            city: "Malibu",
            latitude: 34.0259,
            longitude: -118.7798,
            skillBand: "advanced",
            typicalPaceMinPerMile: [5.2, 7.1],
            weeklyMileageBand: [30, 70],
            visibility: "public",
            memberCount: 6
        }
    ];
    const clubMembers = [
        { userId: coachId, displayName: "Lauren Floris", homeCity: "Malibu", role: "owner", joinedAt: now },
        { userId: activeUser.id, displayName: activeUser.displayName, homeCity: activeUser.homeCity, role: "member", joinedAt: now },
        { userId: teammateId, displayName: "Mia Thompson", homeCity: "Los Angeles", role: "member", joinedAt: now },
        { userId: recruitId, displayName: "Jordan Lee", homeCity: "San Diego", role: "member", joinedAt: now }
    ];
    const clubEvents = [
        {
            id: "sample-event-1",
            clubId: selectedClubId,
            title: "Saturday Long Run",
            scheduledAt: "2026-04-11T15:00:00.000Z",
            distanceKm: 18,
            surface: "trail",
            capacity: 30,
            attendeeCount: 12
        },
        {
            id: "sample-event-2",
            clubId: selectedClubId,
            title: "Track Session",
            scheduledAt: "2026-04-12T23:30:00.000Z",
            distanceKm: 8,
            surface: "track",
            capacity: 24,
            attendeeCount: 10
        }
    ];
    const eventAttendees = {
        "sample-event-1": [
            { userId: activeUser.id, displayName: activeUser.displayName, homeCity: activeUser.homeCity, rsvpedAt: now },
            { userId: teammateId, displayName: "Mia Thompson", homeCity: "Los Angeles", rsvpedAt: now }
        ],
        "sample-event-2": [
            { userId: activeUser.id, displayName: activeUser.displayName, homeCity: activeUser.homeCity, rsvpedAt: now }
        ]
    };
    const assignments = [
        {
            id: "sample-assignment-1",
            clubId: selectedClubId,
            title: "Threshold 5 x 6 minutes",
            description: "Warm up, then complete five reps at controlled threshold effort with two-minute jog recovery.",
            dueAt: "2026-04-10T23:59:00.000Z",
            type: "tempo",
            kind: "training",
            coachName: "Lauren Floris",
            status: "assigned",
            linkedActivities: [
                {
                    id: "sample-activity-1",
                    provider: "strava",
                    providerActivityId: "strava-sample-1",
                    userId: activeUser.id,
                    title: "Morning Threshold Session",
                    startedAt: "2026-04-10T14:00:00.000Z",
                    distanceMeters: 12400,
                    movingTimeSeconds: 2845,
                    elapsedTimeSeconds: 3010,
                    elevationGainMeters: 64,
                    averageHeartRate: 167,
                    averagePaceSecondsPerKm: 229,
                    sportType: "run",
                    visibility: "public",
                    sourcePayload: {}
                }
            ],
            availableActivities: [
                {
                    id: "sample-activity-2",
                    provider: "strava",
                    providerActivityId: "strava-sample-2",
                    userId: activeUser.id,
                    title: "Double Shakeout",
                    startedAt: "2026-04-10T23:00:00.000Z",
                    distanceMeters: 5600,
                    movingTimeSeconds: 1620,
                    elapsedTimeSeconds: 1715,
                    elevationGainMeters: 28,
                    averageHeartRate: 141,
                    averagePaceSecondsPerKm: 289,
                    sportType: "run",
                    visibility: "public",
                    sourcePayload: {}
                }
            ],
            uploads: []
        },
        {
            id: "sample-assignment-2",
            clubId: selectedClubId,
            title: "Travel Form Upload",
            description: "Fill out the meet travel form and upload your signed copy. The coach link should open in browser.",
            dueAt: "2026-04-12T18:00:00.000Z",
            type: "race_prep",
            kind: "upload",
            externalUrl: "https://victorylap.app/sample-travel-form",
            coachName: "Lauren Floris",
            status: "in_progress",
            notes: "Need one signed PDF or photo of the form.",
            linkedActivities: [],
            availableActivities: [],
            uploads: []
        }
    ];
    const localSocialPosts = [
        {
            id: "local-social-owned-sample",
            authorId: activeUser.id,
            authorName: activeUser.displayName,
            teamName: "Victory Lap Performance",
            content: "Locked in a strong session this morning. Felt relaxed through the last rep and still had another gear.",
            highlightedResult: "5 x 6 minutes threshold",
            tags: ["workout", "tempo", "sample"],
            visibility: "team",
            likeCount: 6,
            commentCount: 2,
            createdAt: now,
            previewMediaUri: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1200&q=80",
            previewMediaName: "sample-session.jpg",
            previewMediaType: "image/jpeg"
        },
        {
            id: "local-social-teammate-sample",
            authorId: teammateId,
            authorName: "Mia Thompson",
            teamName: "Victory Lap Performance",
            content: "Easy day shakeout and mobility after class. Legs are coming around.",
            highlightedResult: "5.2 mi recovery",
            tags: ["recovery", "team"],
            visibility: "team",
            likeCount: 4,
            commentCount: 1,
            createdAt: "2026-04-10T04:00:00.000Z"
        }
    ];
    const recruitingPrograms = [
        {
            id: "sample-program-pepperdine",
            schoolName: "Pepperdine University",
            level: "college",
            division: "ncaa_d1",
            city: "Malibu",
            state: "CA",
            conference: "WCC",
            contacts: {
                website: "https://pepperdinewaves.com",
                coachName: "Lauren Floris",
                coachEmail: "xctrack@pepperdine.edu",
                admissionsEmail: "admission@pepperdine.edu",
                coaches: [
                    { name: "Lauren Floris", title: "Head Coach", email: "xctrack@pepperdine.edu" },
                    { name: "Victor Pataky", title: "Assistant Coach", email: "xctrack@pepperdine.edu" }
                ]
            },
            crossCountryFocus: "West Coast training environment with strong mid-distance and distance progression.",
            cultureNote: "Tight-knit roster, ocean access, and a mix of track precision with cross-country volume.",
            rosterSize: 28,
            verificationStatus: "verified",
            providedByCoachName: "Lauren Floris",
            providedByOrganization: "Pepperdine Waves",
            editableByCoach: true,
            standardsSource: "verified_program",
            standards: [
                { id: "std-1", eventName: "800m", mark: "2:10", category: "target" },
                { id: "std-2", eventName: "1500m", mark: "4:12", category: "target" },
                { id: "std-3", eventName: "5K", mark: "15:15", category: "development" }
            ],
            estimatedBands: [
                { eventName: "800m", topMark: "1:50", medianMark: "2:08", floorMark: "2:17", sourceEvents: ["800m"], sampleSize: 8 },
                { eventName: "1500m", topMark: "3:42", medianMark: "4:05", floorMark: "4:18", sourceEvents: ["1500m"], sampleSize: 10 },
                { eventName: "5K", topMark: "13:50", medianMark: "14:52", floorMark: "15:33", sourceEvents: ["5K"], sampleSize: 9 }
            ],
            compareMetrics: {
                freshmanEntryBand: "1500m 4:12",
                sourceLabel: "Verified by program",
                dataStatus: "verified_program",
                reviewCount: 3,
                verifiedReviewCount: 2,
                currentMemberCount: 18,
                claimedMemberCount: 2,
                entryBandStatus: "verified",
                contactLevel: "coach_and_admissions",
                completenessScore: 94,
                completenessTier: "complete",
                missingSignals: []
            },
            members: [
                {
                    id: "program-member-1",
                    displayName: "Noah Ramirez",
                    classYear: "Freshman",
                    hometown: "Austin, TX",
                    eventFocus: "Middle Distance",
                    objectiveSummary: "Freshman contributor with 800m/1500m strength and room to grow in cross country.",
                    isCurrentMember: true,
                    claimStatus: "unclaimed",
                    marks: [
                        { id: "m1", eventName: "800m", mark: "1:54.21", sourceType: "official_results", sourceLabel: "TFRRS" },
                        { id: "m2", eventName: "1500m", mark: "3:48.66", sourceType: "official_results", sourceLabel: "TFRRS" }
                    ]
                },
                {
                    id: "program-member-2",
                    displayName: "Mia Thompson",
                    classYear: "Sophomore",
                    hometown: "Los Angeles, CA",
                    eventFocus: "Distance",
                    objectiveSummary: "Versatile distance runner with strong XC range and improving track speed.",
                    isCurrentMember: true,
                    claimStatus: "claimed",
                    claimedByUserId: teammateId,
                    claimedByName: "Mia Thompson",
                    favoriteMovie: "Moneyball",
                    favoriteAthlete: "Faith Kipyegon",
                    personalNote: "Ask me about balancing labs with training.",
                    marks: [
                        { id: "m3", eventName: "5K", mark: "16:21", sourceType: "official_results", sourceLabel: "TFRRS" },
                        { id: "m4", eventName: "6K", mark: "21:05", sourceType: "official_results", sourceLabel: "XC Results" }
                    ]
                }
            ],
            reviews: [
                {
                    id: "review-1",
                    authorUserId: teammateId,
                    authorLabel: "Verified anonymous athlete",
                    rating: 5,
                    body: "Small roster feel, direct coach access, and a great place if you want development without feeling lost.",
                    anonymous: true,
                    verifiedClaim: true,
                    createdAt: now
                }
            ],
            isBookmarked: true
        }
    ];
    const brandDealOpportunities = [
        {
            id: "deal-1",
            brandName: "Pacific Peak Running",
            campaignTitle: "Summer Mileage Journal",
            summary: "Share two training posts and one race-week recap.",
            compensation: "$750 + apparel",
            deliverables: "Two feed posts, one story set, one gear photo",
            locationType: "remote",
            sportFocus: "Distance Running",
            acceptedRoles: ["distance", "cross country"],
            applicationDeadline: "2026-05-01T23:59:00.000Z",
            status: "open",
            complianceStatus: "approved",
            disclosureRequired: true,
            termsVersion: "v1.2",
            flagged: false,
            verifiedOrganization: "Pacific Peak Running",
            applicationId: "deal-app-1",
            applicationStatus: "offered",
            applicationComplianceStatus: "approved",
            applicationPaymentStatus: "pending",
            applicationOfferTermsVersion: "v1.2"
        }
    ];
    const coachVerification = {
        id: "coach-verification-sample",
        userId: activeUser.id,
        organizationName: "Victory Lap Performance",
        level: "college",
        title: "Assistant Coach",
        status: "verified",
        verifiedAt: now,
        notes: "Sample coach access enabled."
    };
    const nilPartnerVerification = {
        id: "nil-verification-sample",
        userId: activeUser.id,
        organizationName: "Victory Lap Collective",
        title: "Partnership Lead",
        website: "https://victorylap.app/sample",
        status: "verified",
        verifiedAt: now,
        notes: "Sample NIL partner access enabled."
    };
    const adminUsers = [
        {
            id: activeUser.id,
            email: activeUser.email,
            displayName: activeUser.displayName,
            homeCity: activeUser.homeCity,
            experienceLevel: activeUser.experienceLevel,
            isAdmin: true
        },
        {
            id: teammateId,
            email: "mia@example.com",
            displayName: "Mia Thompson",
            homeCity: "Los Angeles",
            experienceLevel: "advanced",
            isAdmin: false
        }
    ];
    const adminAuditEntries = [
        {
            id: "audit-1",
            actorUserId: activeUser.id,
            actorLabel: activeUser.displayName,
            accessMode: "account",
            action: "program_member_reconciled",
            outcome: "merged",
            targetType: "program_member",
            targetId: "program-member-1",
            targetLabel: "Pepperdine roster merge",
            details: "Merged official results profile into roster profile.",
            createdAt: now
        }
    ];
    const pendingCoachVerifications = [];
    const pendingNilPartnerVerifications = [
        {
            userId: "pending-nil-1",
            displayName: "Avery Cole",
            email: "partnerships@pacificpeak.com",
            organizationName: "Pacific Peak Running",
            title: "Talent Partnerships",
            website: "https://pacificpeak.example",
            notes: "Awaiting brand verification.",
            updatedAt: now
        }
    ];
    const pendingPersonalBestReviews = [
        {
            id: "pending-pb-1",
            athleteId: teammateId,
            athleteName: "Mia Thompson",
            eventName: "5K",
            mark: "16:21",
            season: "2026",
            sourceNote: "Official result",
            updatedAt: now
        }
    ];
    const organizerApplications = [
        {
            id: "deal-app-1",
            opportunityId: "deal-1",
            opportunityTitle: "Summer Mileage Journal",
            brandName: "Pacific Peak Running",
            applicantUserId: activeUser.id,
            applicantName: activeUser.displayName,
            applicantEmail: activeUser.email,
            pitch: "I can document a full training block and race-week prep with strong distance content.",
            status: "offered",
            complianceStatus: "approved",
            paymentStatus: "pending",
            offerTermsVersion: "v1.2",
            updatedAt: now
        }
    ];
    const contentReports = [
        {
            id: "report-1",
            reporterUserId: activeUser.id,
            reporterName: activeUser.displayName,
            targetType: "program_review",
            targetId: "review-1",
            targetSummary: "Pepperdine athlete review",
            reason: "Needs moderation follow-up",
            details: "Sample moderation flow",
            status: "open",
            updatedAt: now
        }
    ];
    const myContentReports = [
        {
            id: "report-self-1",
            reporterUserId: activeUser.id,
            reporterName: activeUser.displayName,
            targetType: "social_post",
            targetId: "local-social-teammate-sample",
            targetSummary: "Teammate feed post",
            reason: "Sample resolved report",
            reviewedNotes: "No action required.",
            status: "reviewed",
            updatedAt: now
        }
    ];
    const programMemberCandidates = [
        {
            id: "candidate-1",
            programId: "sample-program-pepperdine",
            schoolName: "Pepperdine University",
            division: "ncaa_d1",
            state: "CA",
            matchReason: "Same athlete with official results alias",
            leftMember: {
                id: "program-member-1",
                displayName: "Noah Ramirez",
                classYear: "Freshman",
                hometown: "Austin, TX",
                eventFocus: "Middle Distance",
                objectiveSummary: "Roster import profile",
                isCurrentMember: true,
                nameAliases: ["Noah A. Ramirez"],
                sourceTypes: ["roster"],
                marksPreview: [{ eventName: "800m", mark: "1:54.21", sourceType: "roster" }]
            },
            rightMember: {
                id: "program-member-duplicate-1",
                displayName: "Noah A. Ramirez",
                eventFocus: "Middle Distance",
                objectiveSummary: "Official results profile",
                isCurrentMember: true,
                nameAliases: ["Noah Ramirez"],
                sourceTypes: ["official_results"],
                marksPreview: [{ eventName: "1500m", mark: "3:48.66", sourceType: "official_results" }]
            }
        }
    ];
    const directoryUsers = [
        { id: teammateId, displayName: "Mia Thompson", homeCity: "Los Angeles", experienceLevel: "advanced" },
        { id: recruitId, displayName: "Jordan Lee", homeCity: "San Diego", experienceLevel: "intermediate" },
        { id: coachId, displayName: "Lauren Floris", homeCity: "Malibu", experienceLevel: "advanced" },
        { id: partnerId, displayName: "Avery Cole", homeCity: "Santa Monica", experienceLevel: "advanced" }
    ];
    const chatConversations = [
        {
            id: "conversation-1",
            title: "Lauren Floris",
            type: "recruiting",
            participants: [
                { userId: activeUser.id, displayName: activeUser.displayName, role: "athlete", lastReadAt: now, isOnline: true, onlineStatusVisible: true },
                { userId: coachId, displayName: "Lauren Floris", role: "coach", lastReadAt: now, isOnline: true, onlineStatusVisible: true }
            ],
            latestMessage: {
                id: "message-2",
                conversationId: "conversation-1",
                senderId: coachId,
                senderName: "Lauren Floris",
                body: "Thanks for reaching out. Happy to answer questions about the program.",
                attachments: [],
                createdAt: now
            },
            unreadCount: 1,
            updatedAt: now
        },
        {
            id: "conversation-2",
            title: "Victory Lap Performance",
            type: "team",
            clubId: selectedClubId,
            participants: [
                { userId: activeUser.id, displayName: activeUser.displayName, role: "athlete", lastReadAt: now, isOnline: true, onlineStatusVisible: true },
                { userId: teammateId, displayName: "Mia Thompson", role: "athlete", lastReadAt: now, isOnline: false, onlineStatusVisible: true },
                { userId: coachId, displayName: "Lauren Floris", role: "coach", lastReadAt: now, isOnline: true, onlineStatusVisible: true }
            ],
            latestMessage: {
                id: "message-4",
                conversationId: "conversation-2",
                senderId: teammateId,
                senderName: "Mia Thompson",
                body: "I posted the warm-up plan in the team feed.",
                attachments: [],
                createdAt: "2026-04-10T08:30:00.000Z"
            },
            unreadCount: 0,
            updatedAt: "2026-04-10T08:30:00.000Z"
        }
    ];
    const messagesByConversation = {
        "conversation-1": [
            {
                id: "message-1",
                conversationId: "conversation-1",
                senderId: activeUser.id,
                senderName: activeUser.displayName,
                body: "Hi Coach Floris, I’m interested in learning more about middle-distance development at Pepperdine.",
                attachments: [],
                createdAt: "2026-04-10T08:45:00.000Z"
            },
            {
                id: "message-2",
                conversationId: "conversation-1",
                senderId: coachId,
                senderName: "Lauren Floris",
                body: "Thanks for reaching out. Happy to answer questions about the program.",
                attachments: [],
                createdAt: now
            }
        ],
        "conversation-2": [
            {
                id: "message-3",
                conversationId: "conversation-2",
                senderId: coachId,
                senderName: "Lauren Floris",
                body: "Tomorrow’s long run starts at 8 a.m. Bring fuel.",
                attachments: [],
                createdAt: "2026-04-10T07:50:00.000Z"
            },
            {
                id: "message-4",
                conversationId: "conversation-2",
                senderId: teammateId,
                senderName: "Mia Thompson",
                body: "I posted the warm-up plan in the team feed.",
                attachments: [],
                createdAt: "2026-04-10T08:30:00.000Z"
            }
        ]
    };
    return {
        dashboard: {
            athlete: {
                ...activeUser,
                isAdmin: true
            },
            recentActivities: assignments[0].linkedActivities,
            activeAssignments: 2,
            uploadQueueCount: 1,
            recruitingBookmarkCount: 1,
            unreadSocialHighlights: 2,
            unreadChatCount: 1,
            pendingPersonalBestCount: 1,
            pendingTeamReviewCount: 1,
            coachVerificationStatus: "verified",
            nextEvent: clubEvents[0]
        },
        accounts: [
            {
                id: "sample-strava-account",
                provider: "strava",
                providerAthleteId: "sample-strava-athlete",
                syncStatus: "connected",
                expiresAt: null,
                lastSyncedAt: now
            }
        ],
        clubs,
        myClubs: clubs,
        selectedClubId,
        clubMembers,
        clubEvents,
        eventAttendees,
        myRsvpEventIds: ["sample-event-1"],
        assignments,
        localSocialPosts,
        recruitingPrograms,
        brandDealOpportunities,
        coachVerification,
        nilPartnerVerification,
        adminUsers,
        adminAuditEntries,
        pendingCoachVerifications,
        pendingNilPartnerVerifications,
        personalBests,
        pendingPersonalBestReviews,
        organizerApplications,
        contentReports,
        myContentReports,
        programMemberCandidates,
        chat: {
            conversations: chatConversations,
            messagesByConversation,
            directoryUsers
        }
    };
}

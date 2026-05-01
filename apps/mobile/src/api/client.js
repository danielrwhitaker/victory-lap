import { mobileConfig } from "../config";
async function fetchJson(path, init) {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
        controller.abort();
    }, 8000);
    const response = await fetch(`${mobileConfig.apiBaseUrl}${path}`, {
        ...init,
        signal: controller.signal
    }).finally(() => {
        clearTimeout(timeout);
    });
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`${response.status}: ${errorText}`);
    }
    return (await response.json());
}
async function fetchText(path, init) {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
        controller.abort();
    }, 8000);
    const response = await fetch(`${mobileConfig.apiBaseUrl}${path}`, {
        ...init,
        signal: controller.signal
    }).finally(() => {
        clearTimeout(timeout);
    });
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`${response.status}: ${errorText}`);
    }
    return response.text();
}
function createAdminHeaders(auth) {
    const headers = {};
    if (auth.accessToken) {
        headers.Authorization = `Bearer ${auth.accessToken}`;
    }
    if (auth.adminReviewKey) {
        headers["x-admin-review-key"] = auth.adminReviewKey;
    }
    return headers;
}
export const apiClient = {
    getClubs(query) {
        const searchParams = new URLSearchParams();
        if (query?.search) {
            searchParams.set("search", query.search);
        }
        if (query?.city) {
            searchParams.set("city", query.city);
        }
        if (query?.skillBand) {
            searchParams.set("skillBand", query.skillBand);
        }
        if (typeof query?.weeklyMileage === "number" && Number.isFinite(query.weeklyMileage)) {
            searchParams.set("weeklyMileage", String(query.weeklyMileage));
        }
        if (query?.sort) {
            searchParams.set("sort", query.sort);
        }
        const queryString = searchParams.toString();
        return fetchJson(`/clubs${queryString ? `?${queryString}` : ""}`);
    },
    async getProfile(accessToken) {
        return fetchJson("/me/profile", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    searchDirectoryUsers(accessToken, search) {
        const searchParams = new URLSearchParams();
        if (search?.trim()) {
            searchParams.set("search", search.trim());
        }
        const queryString = searchParams.toString();
        return fetchJson(`/directory/users${queryString ? `?${queryString}` : ""}`, {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    registerPushDevice(accessToken, input) {
        return fetchJson("/me/devices/push-token", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getDashboard(accessToken) {
        return fetchJson("/me/dashboard", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    getVitals(accessToken) {
        return fetchJson("/me/vitals", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    getAssignments(accessToken) {
        return fetchJson("/me/assignments", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    submitAssignment(accessToken, assignmentId, input) {
        return fetchJson(`/assignments/${assignmentId}/submissions`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    prepareAssignmentUpload(accessToken, assignmentId, input) {
        return fetchJson(`/assignments/${assignmentId}/uploads/prepare`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getSocialPosts(accessToken) {
        return fetchJson("/social/posts", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    createSocialPost(accessToken, input) {
        return fetchJson("/social/posts", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    deleteSocialPost(accessToken, postId) {
        return fetchJson(`/social/posts/${postId}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    getRecruitingPrograms(accessToken, query) {
        const searchParams = new URLSearchParams();
        if (query?.search) {
            searchParams.set("search", query.search);
        }
        if (query?.level && query.level !== "all") {
            searchParams.set("level", query.level);
        }
        if (query?.source && query.source !== "all") {
            searchParams.set("source", query.source);
        }
        if (query?.savedOnly) {
            searchParams.set("savedOnly", "true");
        }
        if (query?.sort) {
            searchParams.set("sort", query.sort);
        }
        if (query?.limit) {
            searchParams.set("limit", String(query.limit));
        }
        const suffix = searchParams.size ? `?${searchParams.toString()}` : "";
        return fetchJson(`/recruiting/programs${suffix}`, {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    toggleRecruitingBookmark(accessToken, programId) {
        return fetchJson(`/recruiting/programs/${programId}/bookmark`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    getCoachVerification(accessToken) {
        return fetchJson("/me/coach-verification", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    requestCoachVerification(accessToken, input) {
        return fetchJson("/me/coach-verification/request", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getNilPartnerVerification(accessToken) {
        return fetchJson("/me/nil-partner-verification", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    requestNilPartnerVerification(accessToken, input) {
        return fetchJson("/me/nil-partner-verification/request", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getPendingCoachVerifications(auth) {
        return fetchJson("/admin/coach-verifications/pending", {
            headers: createAdminHeaders(auth)
        });
    },
    reviewCoachVerification(auth, userId, input) {
        return fetchJson(`/admin/coach-verifications/${userId}/review`, {
            method: "POST",
            headers: {
                ...createAdminHeaders(auth),
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getPendingNilPartnerVerifications(auth) {
        return fetchJson("/admin/nil-partner-verifications/pending", {
            headers: createAdminHeaders(auth)
        });
    },
    reviewNilPartnerVerification(auth, userId, input) {
        return fetchJson(`/admin/nil-partner-verifications/${userId}/review`, {
            method: "POST",
            headers: {
                ...createAdminHeaders(auth),
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getBrandDealOpportunities(accessToken) {
        return fetchJson("/nil/opportunities", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    applyToBrandDeal(accessToken, opportunityId, input) {
        return fetchJson(`/nil/opportunities/${opportunityId}/apply`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getBrandDealApplications(accessToken) {
        return fetchJson("/me/nil/applications", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    reviewBrandDealApplication(accessToken, applicationId, input) {
        return fetchJson(`/me/nil/applications/${applicationId}/review`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    respondToBrandDealApplication(accessToken, applicationId, input) {
        return fetchJson(`/me/nil/applications/${applicationId}/decision`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    submitBrandDealProof(accessToken, applicationId, input) {
        return fetchJson(`/me/nil/applications/${applicationId}/proof`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getOrCreateNilApplicationConversation(accessToken, applicationId) {
        return fetchJson(`/me/nil/applications/${applicationId}/conversation`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    createBrandDealOpportunityForPartner(accessToken, input) {
        return fetchJson("/me/nil/opportunities", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    createBrandDealOpportunity(auth, input) {
        return fetchJson("/admin/nil/opportunities", {
            method: "POST",
            headers: {
                ...createAdminHeaders(auth),
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    createContentReport(accessToken, input) {
        return fetchJson("/reports", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getMyContentReports(accessToken) {
        return fetchJson("/me/reports", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    getContentReports(auth) {
        return fetchJson("/admin/reports", {
            headers: createAdminHeaders(auth)
        });
    },
    reviewContentReport(auth, reportId, input) {
        return fetchJson(`/admin/reports/${reportId}/review`, {
            method: "POST",
            headers: {
                ...createAdminHeaders(auth),
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getAdminUsers(auth, search) {
        const searchParams = new URLSearchParams();
        if (search?.trim()) {
            searchParams.set("search", search.trim());
        }
        const queryString = searchParams.toString();
        return fetchJson(`/admin/users${queryString ? `?${queryString}` : ""}`, {
            headers: createAdminHeaders(auth)
        });
    },
    getAdminAuditEntries(auth, limit) {
        const searchParams = new URLSearchParams();
        if (typeof limit === "number" && Number.isFinite(limit)) {
            searchParams.set("limit", String(limit));
        }
        const queryString = searchParams.toString();
        return fetchJson(`/admin/audit${queryString ? `?${queryString}` : ""}`, {
            headers: createAdminHeaders(auth)
        });
    },
    getFilteredAdminAuditEntries(auth, query) {
        const searchParams = new URLSearchParams();
        if (query?.search?.trim()) {
            searchParams.set("search", query.search.trim());
        }
        if (query?.action) {
            searchParams.set("action", query.action);
        }
        if (query?.targetType) {
            searchParams.set("targetType", query.targetType);
        }
        if (query?.accessMode) {
            searchParams.set("accessMode", query.accessMode);
        }
        if (typeof query?.limit === "number" && Number.isFinite(query.limit)) {
            searchParams.set("limit", String(query.limit));
        }
        const queryString = searchParams.toString();
        return fetchJson(`/admin/audit${queryString ? `?${queryString}` : ""}`, {
            headers: createAdminHeaders(auth)
        });
    },
    exportAdminAuditEntriesCsv(auth, query) {
        const searchParams = new URLSearchParams();
        if (query?.search?.trim()) {
            searchParams.set("search", query.search.trim());
        }
        if (query?.action) {
            searchParams.set("action", query.action);
        }
        if (query?.targetType) {
            searchParams.set("targetType", query.targetType);
        }
        if (query?.accessMode) {
            searchParams.set("accessMode", query.accessMode);
        }
        if (typeof query?.limit === "number" && Number.isFinite(query.limit)) {
            searchParams.set("limit", String(query.limit));
        }
        const queryString = searchParams.toString();
        return fetchText(`/admin/audit/export${queryString ? `?${queryString}` : ""}`, {
            headers: createAdminHeaders(auth)
        });
    },
    setAdminUserStatus(auth, userId, input) {
        return fetchJson(`/admin/users/${userId}/role`, {
            method: "POST",
            headers: {
                ...createAdminHeaders(auth),
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getProgramMemberReconciliationCandidates(auth, search) {
        const searchParams = new URLSearchParams();
        if (search?.trim()) {
            searchParams.set("search", search.trim());
        }
        const queryString = searchParams.toString();
        return fetchJson(`/admin/program-members/reconciliation-candidates${queryString ? `?${queryString}` : ""}`, {
            headers: createAdminHeaders(auth)
        });
    },
    mergeProgramMembers(auth, input) {
        return fetchJson("/admin/program-members/merge", {
            method: "POST",
            headers: {
                ...createAdminHeaders(auth),
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getPersonalBests(accessToken) {
        return fetchJson("/me/personal-bests", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    createPersonalBest(accessToken, input) {
        return fetchJson("/me/personal-bests", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getPendingPersonalBestReviews(accessToken) {
        return fetchJson("/coach/personal-bests/pending", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    verifyPersonalBest(accessToken, personalBestId, input) {
        return fetchJson(`/personal-bests/${personalBestId}/verify`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    createRecruitingProgram(accessToken, input) {
        return fetchJson("/recruiting/programs", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    updateRecruitingProgram(accessToken, programId, input) {
        return fetchJson(`/recruiting/programs/${programId}`, {
            method: "PUT",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    createRecruitingProgramReview(accessToken, programId, input) {
        return fetchJson(`/recruiting/programs/${programId}/reviews`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    claimRecruitingProgram(accessToken, programId) {
        return fetchJson(`/recruiting/programs/${programId}/claim`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    claimRecruitingProgramMember(accessToken, memberProfileId) {
        return fetchJson(`/recruiting/members/${memberProfileId}/claim`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    updateRecruitingProgramMemberProfile(accessToken, memberProfileId, input) {
        return fetchJson(`/recruiting/members/${memberProfileId}/profile`, {
            method: "PUT",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getChatConversations(accessToken) {
        return fetchJson("/me/chat/conversations", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    createChatConversation(accessToken, input) {
        return fetchJson("/me/chat/conversations", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getChatMessages(accessToken, conversationId) {
        return fetchJson(`/chat/conversations/${conversationId}/messages`, {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    markChatConversationRead(accessToken, conversationId) {
        return fetchJson(`/chat/conversations/${conversationId}/read`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    sendChatMessage(accessToken, conversationId, input) {
        return fetchJson(`/chat/conversations/${conversationId}/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    prepareChatAttachment(accessToken, conversationId, input) {
        return fetchJson(`/chat/conversations/${conversationId}/attachments/prepare`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    async upsertProfile(accessToken, input) {
        return fetchJson("/me/profile", {
            method: "PUT",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getBootstrap() {
        return fetchJson("/bootstrap");
    },
    getClubEvents(clubId) {
        return fetchJson(`/clubs/${clubId}/events`);
    },
    getClubMembers(clubId) {
        return fetchJson(`/clubs/${clubId}/members`);
    },
    getCoachWorkspace(accessToken, clubId) {
        return fetchJson(`/clubs/${clubId}/coach/workspace`, {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    getEventAttendees(eventId) {
        return fetchJson(`/events/${eventId}/attendees`);
    },
    createClub(accessToken, input) {
        return fetchJson("/me/clubs", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                ...input,
                latitude: 34.0522,
                longitude: -118.2437,
                skillBand: "intermediate",
                paceMin: 8,
                paceMax: 10,
                weeklyMileageMin: 10,
                weeklyMileageMax: 40,
                visibility: "public"
            })
        });
    },
    updateClub(accessToken, clubId, input) {
        return fetchJson(`/clubs/${clubId}`, {
            method: "PUT",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                ...input,
                latitude: 34.0522,
                longitude: -118.2437,
                skillBand: "intermediate",
                paceMin: 8,
                paceMax: 10,
                weeklyMileageMin: 10,
                weeklyMileageMax: 40,
                visibility: "public"
            })
        });
    },
    getMyClubs(accessToken) {
        return fetchJson("/me/clubs", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    joinClub(accessToken, clubId) {
        return fetchJson(`/clubs/${clubId}/join`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    leaveClub(accessToken, clubId) {
        return fetchJson(`/clubs/${clubId}/join`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    transferClubOwnership(accessToken, clubId, nextOwnerId) {
        return fetchJson(`/clubs/${clubId}/transfer-ownership`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                nextOwnerId
            })
        });
    },
    removeClubMember(accessToken, clubId, memberUserId) {
        return fetchJson(`/clubs/${clubId}/members/${memberUserId}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    deleteClub(accessToken, clubId) {
        return fetchJson(`/clubs/${clubId}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    createEvent(accessToken, clubId, input) {
        return fetchJson(`/clubs/${clubId}/events`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                ...input,
                surface: "road",
                capacity: 30
            })
        });
    },
    deleteEvent(accessToken, eventId) {
        return fetchJson(`/events/${eventId}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    createCoachGroup(accessToken, clubId, input) {
        return fetchJson(`/clubs/${clubId}/coach/groups`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    toggleCoachGroupMember(accessToken, clubId, groupId, memberUserId) {
        return fetchJson(`/clubs/${clubId}/coach/groups/${groupId}/members`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                memberUserId
            })
        });
    },
    createCoachInvite(accessToken, clubId, input) {
        return fetchJson(`/clubs/${clubId}/coach/invites`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    createCoachAssignment(accessToken, clubId, input) {
        return fetchJson(`/clubs/${clubId}/coach/assignments`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(input)
        });
    },
    getActivities(accessToken) {
        return fetchJson("/me/activities", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    getAccounts(accessToken) {
        return fetchJson("/me/accounts", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    getMyRsvps(accessToken) {
        return fetchJson("/me/rsvps", {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    getStravaAuthorizationUrl(accessToken, redirectUri) {
        const searchParams = new URLSearchParams();
        if (redirectUri) {
            searchParams.set("redirectUri", redirectUri);
        }
        const queryString = searchParams.toString();
        return fetchJson(`/me/providers/strava/start${queryString ? `?${queryString}` : ""}`, {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    syncStrava(accessToken) {
        return fetchJson("/me/providers/strava/sync", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    rsvpToEvent(accessToken, eventId) {
        return fetchJson(`/events/${eventId}/rsvp`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    },
    cancelRsvp(accessToken, eventId) {
        return fetchJson(`/events/${eventId}/rsvp`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    }
};

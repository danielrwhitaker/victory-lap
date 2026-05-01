import React, { useDeferredValue, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type {
  CoachVerification,
  RecruitingDivision,
  RecruitingProgram,
  RecruitingProgramsQuery,
  VerifiedPersonalBest
} from "@victorylap/domain";
import { ActionButton } from "../home/action-button";
import { LoadingSkeleton } from "../home/loading-skeleton";
import { StatusPanel } from "../home/status-panel";
import { RecruitingProgramCard } from "./recruiting-program-card";
import { RecruitingProgramSummaryCard } from "./recruiting-program-summary-card";
import { SectionCard } from "./section-card";

type RecruitingScreenProps = {
  programs: RecruitingProgram[];
  bookmarkCount: number;
  coachVerification: CoachVerification | null;
  coachModeEnabled: boolean;
  editingProgramId: string | null;
  programSchoolName: string;
  programLevel: "college" | "pro";
  programDivision: RecruitingDivision;
  programCity: string;
  programState: string;
  programConference: string;
  programWebsite: string;
  programCoachContactName: string;
  programCoachContactEmail: string;
  programAdmissionsContactEmail: string;
  programCrossCountryFocus: string;
  programCultureNote: string;
  programRosterSize: string;
  programStandardsText: string;
  reviewSubmittingProgramId: string | null;
  claimingProgramId: string | null;
  claimingMemberId: string | null;
  savingMemberId: string | null;
  personalBests: VerifiedPersonalBest[];
  programsQuery: RecruitingProgramsQuery;
  isProgramsLoading: boolean;
  onChangeProgramSchoolName: (value: string) => void;
  onChangeProgramLevel: (value: "college" | "pro") => void;
  onChangeProgramDivision: (value: RecruitingDivision) => void;
  onChangeProgramCity: (value: string) => void;
  onChangeProgramState: (value: string) => void;
  onChangeProgramConference: (value: string) => void;
  onChangeProgramWebsite: (value: string) => void;
  onChangeProgramCoachContactName: (value: string) => void;
  onChangeProgramCoachContactEmail: (value: string) => void;
  onChangeProgramAdmissionsContactEmail: (value: string) => void;
  onChangeProgramCrossCountryFocus: (value: string) => void;
  onChangeProgramCultureNote: (value: string) => void;
  onChangeProgramRosterSize: (value: string) => void;
  onChangeProgramStandardsText: (value: string) => void;
  onSelectProgramForEdit: (program: RecruitingProgram) => void;
  onCancelEditingProgram: () => void;
  onCreateProgram: () => void;
  onClaimProgram: (programId: string) => void;
  isProgramSaving: boolean;
  onToggleBookmark: (programId: string) => void;
  onSubmitReview: (programId: string, input: { rating: number; body: string; anonymous?: boolean }) => void;
  onClaimMember: (memberId: string) => void;
  onSaveMemberProfile: (
    memberId: string,
    input: { favoriteMovie: string; favoriteAthlete: string; personalNote: string }
  ) => void;
  onChangeProgramsQuery: (query: RecruitingProgramsQuery) => void;
  onStartConversation: (userId: string, displayName: string) => void;
  onReportReview: (reviewId: string) => void;
};

type ProgramViewMode = "browse" | "saved" | "compare";

export function RecruitingScreen(props: RecruitingScreenProps): React.JSX.Element {
  const isVerifiedCoach = props.coachVerification?.status === "verified";
  const canManagePrograms = isVerifiedCoach || props.coachModeEnabled;
  const [compareProgramIds, setCompareProgramIds] = useState<string[]>([]);
  const [isCompareViewOpen, setIsCompareViewOpen] = useState(false);
  const [programView, setProgramView] = useState<ProgramViewMode>(props.programsQuery.savedOnly ? "saved" : "browse");
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(null);
  const [includeDirectoryPrograms, setIncludeDirectoryPrograms] = useState<boolean>(false);
  const [watchlistEvent, setWatchlistEvent] = useState<string>("all");
  const [watchlistDivision, setWatchlistDivision] = useState<RecruitingDivision | "all">("all");
  const [watchlistState, setWatchlistState] = useState<string>("all");
  const searchValue = props.programsQuery.search ?? "";
  const levelFilter = props.programsQuery.level ?? "all";
  const sourceFilter = props.programsQuery.source ?? "all";
  const savedOnly = props.programsQuery.savedOnly ?? false;
  const sortMode = props.programsQuery.sort ?? "recommended";
  const divisionChoices: RecruitingDivision[] =
    props.programLevel === "pro"
      ? ["pro"]
      : ["ncaa_d1", "ncaa_d2", "ncaa_d3", "naia", "njcaa"];
  const comparedPrograms = useMemo(
    () => props.programs.filter((program) => compareProgramIds.includes(program.id)),
    [compareProgramIds, props.programs]
  );
  const selectedProgram = useMemo(
    () => props.programs.find((program) => program.id === selectedProgramId) ?? null,
    [props.programs, selectedProgramId]
  );
  const watchlistEventOptions = useMemo(() => {
    const eventNames = new Set<string>();
    props.personalBests.forEach((personalBest) => eventNames.add(personalBest.eventName));
    props.programs.forEach((program) => {
      program.standards.forEach((standard) => eventNames.add(standard.eventName));
      program.estimatedBands.forEach((band) => eventNames.add(band.eventName));
    });

    return [...eventNames].sort((left, right) => left.localeCompare(right));
  }, [props.personalBests, props.programs]);
  const watchlistStateOptions = useMemo(() => {
    const states = new Set<string>();
    props.programs.forEach((program) => {
      if (program.state) {
        states.add(program.state);
      }
    });

    return [...states].sort((left, right) => left.localeCompare(right));
  }, [props.programs]);
  const displayedPrograms = useMemo(
    () =>
      props.programs.filter((program) => {
        if (!includeDirectoryPrograms && program.compareMetrics.dataStatus === "directory_only") {
          return false;
        }

        if (watchlistDivision !== "all" && program.division !== watchlistDivision) {
          return false;
        }

        if (watchlistState !== "all" && program.state !== watchlistState) {
          return false;
        }

        if (watchlistEvent !== "all") {
          const normalizedEvent = watchlistEvent.trim().toLowerCase();
          const eventMatches =
            program.standards.some((standard) => standard.eventName.trim().toLowerCase() === normalizedEvent) ||
            program.estimatedBands.some((band) => band.eventName.trim().toLowerCase() === normalizedEvent) ||
            program.members.some((member) =>
              member.marks.some((mark) => mark.eventName.trim().toLowerCase() === normalizedEvent)
            );

          if (!eventMatches) {
            return false;
          }
        }

        return true;
      }),
    [includeDirectoryPrograms, props.programs, watchlistDivision, watchlistEvent, watchlistState]
  );
  const deferredDisplayedPrograms = useDeferredValue(displayedPrograms);
  const savedPrograms = useMemo(
    () => displayedPrograms.filter((program) => program.isBookmarked),
    [displayedPrograms]
  );
  const deferredSavedPrograms = useDeferredValue(savedPrograms);
  const detailPrograms = useMemo(() => {
    if (isCompareViewOpen) {
      return comparedPrograms;
    }

    if (programView === "saved") {
      return savedPrograms;
    }

    if (programView === "compare") {
      return comparedPrograms;
    }

    return displayedPrograms;
  }, [comparedPrograms, displayedPrograms, isCompareViewOpen, programView, savedPrograms]);
  const selectedProgramIndex = selectedProgram
    ? detailPrograms.findIndex((program) => program.id === selectedProgram.id)
    : -1;
  const previousProgram = selectedProgramIndex > 0 ? detailPrograms[selectedProgramIndex - 1] : null;
  const nextProgram =
    selectedProgramIndex >= 0 && selectedProgramIndex < detailPrograms.length - 1
      ? detailPrograms[selectedProgramIndex + 1]
      : null;
  const programLoadingSkeletons = (
    <View style={styles.stack}>
      {[0, 1, 2].map((index) => (
        <View key={index} style={styles.compareSummaryCard}>
          <LoadingSkeleton height={18} width="42%" />
          <LoadingSkeleton height={12} width="64%" />
          <LoadingSkeleton height={12} width="52%" />
          <View style={styles.inlineActions}>
            <LoadingSkeleton height={38} width={132} />
            <LoadingSkeleton height={38} width={110} />
          </View>
        </View>
      ))}
    </View>
  );

  function cycleLevelFilter(): void {
    props.onChangeProgramsQuery({
      ...props.programsQuery,
      level: levelFilter === "all" ? "college" : levelFilter === "college" ? "pro" : "all"
    });
  }

  function cycleSourceFilter(): void {
    const options = ["all", "verified_program", "official_results", "identity_enriched", "directory_only"] as const;
    const currentIndex = options.indexOf(sourceFilter);
    const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % options.length : 0;
    props.onChangeProgramsQuery({
      ...props.programsQuery,
      source: options[nextIndex]
    });
  }

  function openProgramView(view: ProgramViewMode): void {
    setProgramView(view);
    if (view === "saved") {
      props.onChangeProgramsQuery({
        ...props.programsQuery,
        savedOnly: true
      });
      return;
    }

    props.onChangeProgramsQuery({
      ...props.programsQuery,
      savedOnly: false
    });
  }

  function toggleCompareProgram(programId: string): void {
    setCompareProgramIds((current) => {
      if (current.includes(programId)) {
        return current.filter((id) => id !== programId);
      }

      return [...current, programId].slice(-3);
    });
  }

  function openProgramDetail(programId: string, options?: { closeCompareView?: boolean }): void {
    if (options?.closeCompareView) {
      setIsCompareViewOpen(false);
    }
    setSelectedProgramId(programId);
  }

  function cycleWatchlistEvent(): void {
    const options = ["all", ...watchlistEventOptions];
    const currentIndex = options.indexOf(watchlistEvent);
    const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % options.length : 0;
    setWatchlistEvent(options[nextIndex]);
  }

  function cycleWatchlistDivision(): void {
    const options: Array<RecruitingDivision | "all"> = ["all", "ncaa_d1", "ncaa_d2", "ncaa_d3", "naia", "njcaa", "pro"];
    const currentIndex = options.indexOf(watchlistDivision);
    const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % options.length : 0;
    setWatchlistDivision(options[nextIndex]);
  }

  function cycleWatchlistState(): void {
    const options = ["all", ...watchlistStateOptions];
    const currentIndex = options.indexOf(watchlistState);
    const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % options.length : 0;
    setWatchlistState(options[nextIndex]);
  }

  if (isCompareViewOpen && comparedPrograms.length) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.detailHeader}>
          <ActionButton label="Back to Programs" onPress={() => setIsCompareViewOpen(false)} tone="secondary" />
          <View style={styles.detailHeaderCopy}>
            <Text style={styles.title}>Compare Programs</Text>
            <Text style={styles.detailSubtitle}>
              Side-by-side view for fit, contacts, and standards.
            </Text>
          </View>
        </View>
        <SectionCard title="Compare List" subtitle={`${comparedPrograms.length} program${comparedPrograms.length === 1 ? "" : "s"} selected`}>
          <View style={styles.inlineActions}>
            {comparedPrograms.map((program) => (
              <ActionButton
                key={program.id}
                label={program.schoolName}
                onPress={() => openProgramDetail(program.id, { closeCompareView: true })}
                tone="secondary"
              />
            ))}
            <ActionButton
              label="Clear Compare"
              onPress={() => {
                setCompareProgramIds([]);
                setIsCompareViewOpen(false);
              }}
              tone="secondary"
            />
          </View>
        </SectionCard>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.comparePageRow}>
            {comparedPrograms.map((program) => (
              <View key={program.id} style={styles.comparePageCard}>
                <Text style={styles.compareSchool}>{program.schoolName}</Text>
                <Text style={styles.compareMeta}>
                  {program.division.replaceAll("_", " ").toUpperCase()} | {program.city}, {program.state}
                </Text>
                <View style={styles.compareSection}>
                  <Text style={styles.compareSectionTitle}>Snapshot</Text>
                  <Text style={styles.compareMetric}>Source: {program.compareMetrics.sourceLabel}</Text>
                  <Text style={styles.compareMetric}>
                    Completeness: {program.compareMetrics.completenessScore}/100 ({program.compareMetrics.completenessTier})
                  </Text>
                  <Text style={styles.compareMetric}>Roster size: {program.rosterSize}</Text>
                  <Text style={styles.compareMetric}>Current members: {program.compareMetrics.currentMemberCount}</Text>
                </View>
                <View style={styles.compareSection}>
                  <Text style={styles.compareSectionTitle}>Contacts</Text>
                  <Text style={styles.compareMetric}>Access: {program.compareMetrics.contactLevel.replaceAll("_", " ")}</Text>
                  <Text style={styles.compareMetric}>
                    Coach: {program.contacts.coachName ?? program.contacts.coaches?.[0]?.name ?? "Not listed"}
                  </Text>
                  <Text style={styles.compareMetric}>
                    Admissions: {program.contacts.admissionsEmail ?? program.contacts.admissionsUrl ?? "Not listed"}
                  </Text>
                </View>
                <View style={styles.compareSection}>
                  <Text style={styles.compareSectionTitle}>Entry Bands</Text>
                  <Text style={styles.compareMetric}>
                    {program.compareMetrics.freshmanEntryBand
                      ? `Freshman band: ${program.compareMetrics.freshmanEntryBand}`
                      : "Freshman band pending"}
                  </Text>
                  {program.estimatedBands.slice(0, 3).map((band) => (
                    <Text key={`${program.id}-${band.eventName}`} style={styles.compareBand}>
                      {band.eventName}: {band.topMark} / {band.medianMark} / {band.floorMark}
                    </Text>
                  ))}
                </View>
                <View style={styles.compareSection}>
                  <Text style={styles.compareSectionTitle}>Social Proof</Text>
                  <Text style={styles.compareMetric}>
                    Reviews: {program.compareMetrics.reviewCount}
                    {program.compareMetrics.verifiedReviewCount ? ` | ${program.compareMetrics.verifiedReviewCount} verified` : ""}
                  </Text>
                  <Text style={styles.compareMetric}>Claimed members: {program.compareMetrics.claimedMemberCount}</Text>
                  {program.compareMetrics.missingSignals.length ? (
                    <Text style={styles.compareMetric}>
                      Missing: {program.compareMetrics.missingSignals.slice(0, 3).join(", ").replaceAll("_", " ")}
                    </Text>
                  ) : (
                    <Text style={styles.compareMetric}>No major data gaps in this view.</Text>
                  )}
                </View>
                <View style={styles.stack}>
                  <ActionButton
                    label="Open Program"
                    onPress={() => openProgramDetail(program.id, { closeCompareView: true })}
                    tone="secondary"
                  />
                  <ActionButton
                    label={program.isBookmarked ? "Saved" : "Save"}
                    onPress={() => props.onToggleBookmark(program.id)}
                    tone="secondary"
                  />
                  <ActionButton label="Remove" onPress={() => toggleCompareProgram(program.id)} tone="secondary" />
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </ScrollView>
    );
  }

  if (selectedProgram) {
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.detailHeader}>
          <ActionButton label="Back to Programs" onPress={() => setSelectedProgramId(null)} tone="secondary" />
          <View style={styles.detailHeaderCopy}>
            <Text style={styles.title}>{selectedProgram.schoolName}</Text>
            <Text style={styles.detailSubtitle}>
              Full program page with source context, roster, reviews, standards, contacts, and coach-managed details.
            </Text>
          </View>
        </View>
        <SectionCard
          title="Program Navigation"
          subtitle={`Reviewing ${selectedProgramIndex + 1 > 0 ? selectedProgramIndex + 1 : 1} of ${detailPrograms.length || 1} in the current ${isCompareViewOpen ? "compare" : programView} view.`}
        >
          <View style={styles.inlineActions}>
            <ActionButton
              label={previousProgram ? `Previous: ${previousProgram.schoolName}` : "No Previous Program"}
              onPress={() => previousProgram && setSelectedProgramId(previousProgram.id)}
              disabled={!previousProgram}
              tone="secondary"
            />
            <ActionButton
              label={nextProgram ? `Next: ${nextProgram.schoolName}` : "No Next Program"}
              onPress={() => nextProgram && setSelectedProgramId(nextProgram.id)}
              disabled={!nextProgram}
              tone="secondary"
            />
          </View>
        </SectionCard>
        <RecruitingProgramCard
          program={selectedProgram}
          personalBests={props.personalBests}
          isCompareSelected={compareProgramIds.includes(selectedProgram.id)}
          isReviewSubmitting={props.reviewSubmittingProgramId === selectedProgram.id}
          isClaimingProgram={props.claimingProgramId === selectedProgram.id}
          canClaimProgram={canManagePrograms && Boolean(selectedProgram.claimableByCoach)}
          claimingMemberId={props.claimingMemberId}
          savingMemberId={props.savingMemberId}
          onToggleBookmark={() => props.onToggleBookmark(selectedProgram.id)}
          onToggleCompare={() => toggleCompareProgram(selectedProgram.id)}
          onEditProgram={() => props.onSelectProgramForEdit(selectedProgram)}
          onClaimProgram={() => props.onClaimProgram(selectedProgram.id)}
          onSubmitReview={(input) => props.onSubmitReview(selectedProgram.id, input)}
          onClaimMember={props.onClaimMember}
          onSaveMemberProfile={props.onSaveMemberProfile}
          onStartConversation={props.onStartConversation}
          onReportReview={props.onReportReview}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Programs</Text>
      <Text style={styles.subtitle}>Browse, save, and compare program pages.</Text>
      <SectionCard title="Views" subtitle="Switch between discovery, saved schools, and compare.">
        <View style={styles.inlineActions}>
          <ActionButton
            label={`Browse (${displayedPrograms.length})`}
            onPress={() => openProgramView("browse")}
            tone={programView === "browse" ? "primary" : "secondary"}
          />
          <ActionButton
            label={`Saved (${props.bookmarkCount})`}
            onPress={() => openProgramView("saved")}
            tone={programView === "saved" ? "primary" : "secondary"}
          />
          <ActionButton
            label={`Compare (${comparedPrograms.length})`}
            onPress={() => openProgramView("compare")}
            tone={programView === "compare" ? "primary" : "secondary"}
          />
        </View>
      </SectionCard>
      {programView === "browse" ? (
        <>
          <SectionCard title="Watchlist" subtitle="Shape the feed around event, level, and geography.">
            <View style={styles.stack}>
              <View style={styles.inlineActions}>
                <ActionButton
                  label={`Event: ${watchlistEvent === "all" ? "All" : watchlistEvent}`}
                  onPress={cycleWatchlistEvent}
                  tone="secondary"
                />
                <ActionButton
                  label={`Division: ${watchlistDivision === "all" ? "All" : watchlistDivision.replaceAll("_", " ").toUpperCase()}`}
                  onPress={cycleWatchlistDivision}
                  tone="secondary"
                />
                <ActionButton
                  label={`State: ${watchlistState === "all" ? "All" : watchlistState}`}
                  onPress={cycleWatchlistState}
                  tone="secondary"
                />
                <ActionButton
                  label="Reset"
                  onPress={() => {
                    setWatchlistEvent("all");
                    setWatchlistDivision("all");
                    setWatchlistState("all");
                  }}
                  tone="secondary"
                />
              </View>
              <Text style={styles.discoveryMeta}>
                {props.personalBests.length
                  ? `${props.personalBests.length} verified personal best${props.personalBests.length === 1 ? "" : "s"} available for fit matching.`
                  : "Add verified personal bests in Profile to improve fit matching."}
              </Text>
            </View>
          </SectionCard>
          <SectionCard title="Browse" subtitle="Search and filter schools or pro groups.">
            <View style={styles.stack}>
              <TextInput
                onChangeText={(value) => {
                  props.onChangeProgramsQuery({
                    ...props.programsQuery,
                    search: value
                  });
                }}
                placeholder="Search by school, city, conference, or culture"
                placeholderTextColor="#64748B"
                style={styles.input}
                value={searchValue}
              />
              <View style={styles.inlineActions}>
                <ActionButton
                  label={`Level: ${levelFilter === "all" ? "All" : levelFilter === "college" ? "College" : "Pro"}`}
                  onPress={cycleLevelFilter}
                  tone="secondary"
                />
                <ActionButton
                  label={`Source: ${
                    sourceFilter === "all"
                      ? "All"
                      : sourceFilter === "verified_program"
                        ? "Verified"
                        : sourceFilter === "official_results"
                          ? "Official"
                          : sourceFilter === "identity_enriched"
                            ? "Enriched"
                            : "Directory"
                  }`}
                  onPress={cycleSourceFilter}
                  tone="secondary"
                />
                <ActionButton
                  label={includeDirectoryPrograms ? "Show Directory Rows" : "Hide Directory Rows"}
                  onPress={() => setIncludeDirectoryPrograms((current) => !current)}
                  tone="secondary"
                />
                <ActionButton
                  label={sortMode === "recommended" ? "Sort: Recommended" : "Sort: A-Z"}
                  onPress={() => {
                    props.onChangeProgramsQuery({
                      ...props.programsQuery,
                      sort: sortMode === "recommended" ? "alphabetical" : "recommended"
                    });
                  }}
                  tone="secondary"
                />
              </View>
              <Text style={styles.discoveryMeta}>
                {props.isProgramsLoading
                  ? "Refreshing program database..."
                  : `Showing ${displayedPrograms.length} match${displayedPrograms.length === 1 ? "" : "es"}${includeDirectoryPrograms ? ", including directory rows." : ", with lighter directory rows hidden by default."}`}
              </Text>
            </View>
          </SectionCard>
        </>
      ) : null}
      {programView === "compare" ? (
        <SectionCard
          title="Compare"
          subtitle="Keep up to three programs side by side."
        >
          {comparedPrograms.length ? (
            <View style={styles.compareSummaryCard}>
              <Text style={styles.compareMetric}>
                {comparedPrograms.length} program{comparedPrograms.length === 1 ? "" : "s"} in compare.
              </Text>
              <View style={styles.inlineActions}>
                <ActionButton label="Open Compare View" onPress={() => setIsCompareViewOpen(true)} tone="secondary" />
                <ActionButton label="Clear" onPress={() => setCompareProgramIds([])} tone="secondary" />
              </View>
              {comparedPrograms.map((program) => (
                <RecruitingProgramSummaryCard
                  key={program.id}
                  program={program}
                  isCompareSelected={compareProgramIds.includes(program.id)}
                  isClaimingProgram={props.claimingProgramId === program.id}
                  canClaimProgram={canManagePrograms && Boolean(program.claimableByCoach)}
                  onOpen={() => openProgramDetail(program.id)}
                  onToggleBookmark={() => props.onToggleBookmark(program.id)}
                  onToggleCompare={() => toggleCompareProgram(program.id)}
                  onClaimProgram={() => props.onClaimProgram(program.id)}
                />
              ))}
            </View>
          ) : (
            <StatusPanel title="No programs in compare" body="Add up to three programs from Browse or Saved to compare them side by side." />
          )}
        </SectionCard>
      ) : null}
      {programView === "saved" ? (
        <SectionCard
          title="Saved"
          subtitle="Your bookmarked programs."
        >
          {props.isProgramsLoading ? (
            programLoadingSkeletons
          ) : savedPrograms.length ? (
            <View style={styles.stack}>
              <Text style={styles.discoveryMeta}>
                Showing {savedPrograms.length} saved program{savedPrograms.length === 1 ? "" : "s"} in the current watchlist.
              </Text>
                {deferredSavedPrograms.map((program) => (
                  <RecruitingProgramSummaryCard
                    key={program.id}
                    program={program}
                  isCompareSelected={compareProgramIds.includes(program.id)}
                  isClaimingProgram={props.claimingProgramId === program.id}
                  canClaimProgram={canManagePrograms && Boolean(program.claimableByCoach)}
                  onOpen={() => openProgramDetail(program.id)}
                  onToggleBookmark={() => props.onToggleBookmark(program.id)}
                  onToggleCompare={() => toggleCompareProgram(program.id)}
                  onClaimProgram={() => props.onClaimProgram(program.id)}
                />
              ))}
            </View>
          ) : (
            <StatusPanel title="No saved programs" body="Bookmark programs from Browse to save them here." />
          )}
        </SectionCard>
      ) : null}
      {canManagePrograms ? (
        <SectionCard
          title={props.editingProgramId ? "Edit Program Page" : "Coach Program Page"}
          subtitle="Verified coaches can publish or update contacts, standards, roster notes, and program details."
        >
          <View style={styles.stack}>
            <TextInput
              onChangeText={props.onChangeProgramSchoolName}
              placeholder="Program or school name"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.programSchoolName}
            />
            <View style={styles.inlineActions}>
              <ActionButton
                label={`Level: ${props.programLevel === "college" ? "College" : "Pro"}`}
                onPress={() => {
                  props.onChangeProgramLevel(props.programLevel === "college" ? "pro" : "college");
                }}
                tone="secondary"
              />
              <ActionButton
                label={`Division: ${props.programDivision.replaceAll("_", " ").toUpperCase()}`}
                onPress={() => {
                  const currentIndex = divisionChoices.indexOf(props.programDivision);
                  const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % divisionChoices.length : 0;
                  props.onChangeProgramDivision(divisionChoices[nextIndex]);
                }}
                tone="secondary"
              />
            </View>
            <TextInput
              onChangeText={props.onChangeProgramCity}
              placeholder="City"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.programCity}
            />
            <TextInput
              onChangeText={props.onChangeProgramState}
              placeholder="State"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.programState}
            />
            <TextInput
              onChangeText={props.onChangeProgramConference}
              placeholder="Conference or circuit"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.programConference}
            />
            <TextInput
              onChangeText={props.onChangeProgramWebsite}
              placeholder="Program website"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.programWebsite}
            />
            <TextInput
              onChangeText={props.onChangeProgramCoachContactName}
              placeholder="Coach contact name"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.programCoachContactName}
            />
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={props.onChangeProgramCoachContactEmail}
              placeholder="Coach contact email"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.programCoachContactEmail}
            />
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={props.onChangeProgramAdmissionsContactEmail}
              placeholder="Admissions office email"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.programAdmissionsContactEmail}
            />
            <TextInput
              onChangeText={props.onChangeProgramCrossCountryFocus}
              placeholder="Training or XC focus"
              placeholderTextColor="#64748B"
              style={[styles.input, styles.multilineInput]}
              value={props.programCrossCountryFocus}
              multiline
            />
            <TextInput
              onChangeText={props.onChangeProgramCultureNote}
              placeholder="Culture note"
              placeholderTextColor="#64748B"
              style={[styles.input, styles.multilineInput]}
              value={props.programCultureNote}
              multiline
            />
            <TextInput
              keyboardType="number-pad"
              onChangeText={props.onChangeProgramRosterSize}
              placeholder="Roster size"
              placeholderTextColor="#64748B"
              style={styles.input}
              value={props.programRosterSize}
            />
            <TextInput
              multiline
              onChangeText={props.onChangeProgramStandardsText}
              placeholder={"Standards, one per line: 1600m|4:22|target"}
              placeholderTextColor="#64748B"
              style={[styles.input, styles.standardsInput]}
              value={props.programStandardsText}
            />
            <View style={styles.inlineActions}>
              <ActionButton
                disabled={props.isProgramSaving}
                label={
                  props.isProgramSaving
                    ? "Saving..."
                    : props.editingProgramId
                      ? "Update Program"
                      : "Publish Program"
                }
                onPress={props.onCreateProgram}
              />
              {props.editingProgramId ? (
                <ActionButton label="Cancel" onPress={props.onCancelEditingProgram} tone="secondary" />
              ) : null}
            </View>
          </View>
        </SectionCard>
      ) : null}
      {programView === "browse" ? (
        props.isProgramsLoading ? (
          programLoadingSkeletons
        ) : deferredDisplayedPrograms.length ? (
          deferredDisplayedPrograms.map((program) => (
            <RecruitingProgramSummaryCard
              key={program.id}
              program={program}
              isCompareSelected={compareProgramIds.includes(program.id)}
              isClaimingProgram={props.claimingProgramId === program.id}
              canClaimProgram={canManagePrograms && Boolean(program.claimableByCoach)}
              onOpen={() => openProgramDetail(program.id)}
              onToggleBookmark={() => props.onToggleBookmark(program.id)}
              onToggleCompare={() => toggleCompareProgram(program.id)}
              onClaimProgram={() => props.onClaimProgram(program.id)}
            />
          ))
        ) : (
          <StatusPanel title="No programs match" body="Try widening your event, division, or state watchlist filters." />
        )
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, padding: 20 },
  title: { color: "#E2E8F0", fontSize: 20, fontWeight: "800" },
  subtitle: { color: "#94A3B8", fontSize: 13, lineHeight: 18 },
  detailHeader: {
    gap: 12
  },
  detailHeaderCopy: {
    gap: 4
  },
  detailSubtitle: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 19
  },
  stack: { gap: 12 },
  inlineActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  discoveryMeta: {
    color: "#94A3B8",
    fontSize: 12
  },
  compareRow: {
    flexDirection: "row",
    gap: 12
  },
  compareSummaryCard: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    padding: 14
  },
  compareCard: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
    padding: 14,
    width: 220
  },
  compareSchool: {
    color: "#F8FAFC",
    fontSize: 15,
    fontWeight: "800"
  },
  compareMeta: {
    color: "#7DD3FC",
    fontSize: 12
  },
  compareMetric: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 18
  },
  compareBand: {
    color: "#93C5FD",
    fontSize: 12,
    lineHeight: 18
  },
  comparePageRow: {
    flexDirection: "row",
    gap: 12
  },
  comparePageCard: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    padding: 16,
    width: 300
  },
  compareSection: {
    gap: 6
  },
  compareSectionTitle: {
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "800"
  },
  input: {
    backgroundColor: "#0F172A",
    borderColor: "#334155",
    borderRadius: 12,
    borderWidth: 1,
    color: "#F8FAFC",
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  multilineInput: {
    minHeight: 88,
    textAlignVertical: "top"
  },
  standardsInput: {
    minHeight: 120,
    textAlignVertical: "top"
  }
});

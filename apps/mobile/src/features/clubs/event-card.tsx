import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Event, EventAttendeeSummary } from "@victorylap/domain";
import { ActionButton } from "../home/action-button";

type EventCardProps = {
  event: Event;
  attendees: EventAttendeeSummary[];
  attending: boolean;
  onToggleRsvp: () => void;
  onOpen?: () => void;
};

export function EventCard({ event, attendees, attending, onToggleRsvp, onOpen }: EventCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{event.title}</Text>
      <Text style={styles.meta}>
        {event.distanceKm} km | {event.surface} | {event.scheduledAt}
      </Text>
      <Text style={styles.meta}>Attendees: {event.attendeeCount ?? attendees.length}</Text>
      <Text style={styles.attendees}>
        {attendees.length > 0 ? attendees.map((attendee) => attendee.displayName).join(", ") : "No RSVPs yet."}
      </Text>
      <View style={styles.actions}>
        {onOpen ? <ActionButton label="Open" onPress={onOpen} tone="secondary" /> : null}
        <ActionButton label={attending ? "Cancel RSVP" : "RSVP"} onPress={onToggleRsvp} tone={attending ? "secondary" : "primary"} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: "#1F2937"
  },
  title: {
    color: "#F8FAFC",
    fontSize: 16,
    fontWeight: "700"
  },
  meta: {
    color: "#CBD5E1",
    fontSize: 13
  },
  attendees: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 18
  },
  actions: {
    gap: 8
  }
});

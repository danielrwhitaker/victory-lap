import type { Club, Event } from "@victorylap/domain";
import type { Event as PrismaEvent } from "@prisma/client";

type PrismaClub = {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  city: string;
  latitude: number;
  longitude: number;
  skillBand: Club["skillBand"];
  paceMin: number;
  paceMax: number;
  weeklyMileageMin: number;
  weeklyMileageMax: number;
  visibility: Club["visibility"];
  memberships: Array<{ id: string }>;
};

type PrismaEventWithRsvps = {
  id: string;
  clubId: string;
  title: string;
  scheduledAt: Date;
  distanceKm: number;
  surface: Event["surface"];
  capacity: number;
  rsvps: Array<{ id: string }>;
};

export function toDomainClub(club: PrismaClub): Club {
  return {
    id: club.id,
    ownerId: club.ownerId,
    name: club.name,
    description: club.description,
    city: club.city,
    latitude: club.latitude,
    longitude: club.longitude,
    skillBand: club.skillBand,
    typicalPaceMinPerMile: [club.paceMin, club.paceMax],
    weeklyMileageBand: [club.weeklyMileageMin, club.weeklyMileageMax],
    visibility: club.visibility,
    memberCount: club.memberships.length
  };
}

export function toDomainEvent(event: PrismaEvent | PrismaEventWithRsvps): Event {
  return {
    id: event.id,
    clubId: event.clubId,
    title: event.title,
    scheduledAt: event.scheduledAt.toISOString(),
    distanceKm: event.distanceKm,
    surface: event.surface,
    capacity: event.capacity,
    attendeeCount: "rsvps" in event ? event.rsvps.length : undefined
  };
}

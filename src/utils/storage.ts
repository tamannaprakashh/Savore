import { Reservation } from '../types';
import { SEED_RESERVATIONS } from '../data/restaurantData';

const RESERVATIONS_KEY = 'savore_reservations_v1';
const LEGACY_KEY_MM = 'maison_meil_reservations_v1';
const LEGACY_KEY = 'saffron_ash_reservations_v1';

export function generateBookingReference(): string {
  const num = Math.floor(1000 + Math.random() * 8999);
  return `SAV-2026-${num}`;
}

export function loadReservations(): Reservation[] {
  try {
    const raw =
      window.localStorage.getItem(RESERVATIONS_KEY) ||
      window.localStorage.getItem(LEGACY_KEY_MM) ||
      window.localStorage.getItem(LEGACY_KEY);
    if (!raw) {
      return SEED_RESERVATIONS;
    }
    const parsed = JSON.parse(raw) as Reservation[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return SEED_RESERVATIONS;
    }
    // Keep live bookings first, merged with seeds without duplicate IDs
    const liveIds = new Set(parsed.map((r) => r.id));
    const missingSeeds = SEED_RESERVATIONS.filter((s) => !liveIds.has(s.id));
    return [...parsed, ...missingSeeds];
  } catch {
    return SEED_RESERVATIONS;
  }
}

export function saveReservation(booking: Reservation): Reservation[] {
  const existing = loadReservations();
  const updated = [booking, ...existing];
  try {
    window.localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(updated));
  } catch {
    // Graceful fallback if storage quota is disabled
  }
  return updated;
}

export interface LiveOpenStatus {
  isOpen: boolean;
  label: string;
  detail: string;
}

/**
 * Computes real-time Open / Closed status based on the visitor's local clock.
 * Lunch: Tue–Sun 12:00 PM – 2:30 PM
 * Dinner: Tue–Sun 5:30 PM – 11:00 PM (Mon closed)
 */
export function getRestaurantOpenStatus(now = new Date()): LiveOpenStatus {
  const day = now.getDay(); // 0 = Sun, 1 = Mon, ...
  const minutes = now.getHours() * 60 + now.getMinutes();

  const lunchStart = 12 * 60;
  const lunchEnd = 14 * 60 + 30;
  const dinnerStart = 17 * 60 + 30;
  const dinnerEnd = 23 * 60;

  if (day === 1) {
    return {
      isOpen: false,
      label: 'Closed · Opens Tuesday at 12:00 PM',
      detail: 'Our hearth rests on Mondays for wood curing and spice roasting.',
    };
  }

  if (minutes >= lunchStart && minutes < lunchEnd) {
    return {
      isOpen: true,
      label: 'Open Now · Lunch Service',
      detail: 'Serving until 2:30 PM today.',
    };
  }

  if (minutes >= dinnerStart && minutes < dinnerEnd) {
    return {
      isOpen: true,
      label: 'Open Now · Dinner Service',
      detail: 'Last seating 9:45 PM · Kitchen open until 11:00 PM.',
    };
  }

  if (minutes < lunchStart) {
    return {
      isOpen: false,
      label: 'Closed · Opens Today at 12:00 PM',
      detail: 'Preparations are underway for midday hearth service.',
    };
  }

  if (minutes >= lunchEnd && minutes < dinnerStart) {
    return {
      isOpen: false,
      label: 'Closed · Opens Today at 5:30 PM',
      detail: 'Intermission between lunch and evening service.',
    };
  }

  const nextDayLabel = day === 0 ? 'Tuesday' : 'Tomorrow';
  return {
    isOpen: false,
    label: `Closed · Opens ${nextDayLabel} at 12:00 PM`,
    detail: 'Evening service has concluded for tonight.',
  };
}

import { type Locale } from "@/lib/i18n/types";

/**
 * Broadcast announcements (server process singleton). Each entry carries all
 * six locales; fan surfaces render the viewer's language. Delivered to
 * clients inside the shared telemetry SSE frames — one connection app-wide.
 */

/** A broadcast PA announcement in all six locales. */
export interface Announcement {
  readonly id: string;
  /** Sim minute at broadcast time (for display alongside the match clock). */
  readonly simMinute: number;
  readonly translations: Readonly<Record<Locale, string>>;
}

const MAX_ANNOUNCEMENTS = 10;

interface AnnouncementsGlobal {
  __stadiumiqAnnouncements?: { list: Announcement[]; nextId: number };
}

function getState(): { list: Announcement[]; nextId: number } {
  const store = globalThis as AnnouncementsGlobal;
  store.__stadiumiqAnnouncements ??= { list: [], nextId: 1 };
  return store.__stadiumiqAnnouncements;
}

/** Record a new broadcast (capped ring buffer, newest-first). */
export function addAnnouncement(
  simMinute: number,
  translations: Readonly<Record<Locale, string>>,
): Announcement {
  const state = getState();
  const announcement: Announcement = { id: `PA-${state.nextId}`, simMinute, translations };
  state.nextId += 1;
  state.list.unshift(announcement);
  if (state.list.length > MAX_ANNOUNCEMENTS) state.list.length = MAX_ANNOUNCEMENTS;
  return announcement;
}

/** Newest first. */
export function listAnnouncements(): readonly Announcement[] {
  return getState().list;
}

/** Test hook: reset the singleton. */
export function resetAnnouncementsForTest(): void {
  (globalThis as AnnouncementsGlobal).__stadiumiqAnnouncements = undefined;
}

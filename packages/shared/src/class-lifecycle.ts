import { z } from 'zod';
import { ReasonSchema } from './admin.js';
import type { PermissionKey } from './permissions.js';
import type { CLASS_STATUSES } from './timetables.js';

/**
 * The allowed class-status changes (CLASS_LIFECYCLE.md §4), as one table shared by the API and the
 * apps. The API is the only place a status changes; the apps use this table only to decide which
 * buttons to show. Automatic changes (UNCONFIRMED, UNDER_REVIEW, auto-end) come with monitoring.
 */
type Status = (typeof CLASS_STATUSES)[number];

const NOT_STARTED: Status[] = ['SCHEDULED', 'CONFIRMED', 'POSTPONED', 'UNCONFIRMED', 'UNDER_REVIEW'];

export interface ClassAction {
  to: Status;
  /** Statuses from which the class's own lecturer may do this (empty: lecturers may not). */
  lecturerFrom: Status[];
  /** Statuses from which an administrator (within scope) may do this. */
  adminFrom: Status[];
  lecturerPermission?: PermissionKey;
  adminPermission?: PermissionKey;
  /** A reason is required and recorded. */
  needsReason: boolean;
  label: string;
}

export const CLASS_ACTIONS = {
  confirm: {
    to: 'CONFIRMED',
    lecturerFrom: ['SCHEDULED'],
    adminFrom: [],
    lecturerPermission: 'class_sessions.start',
    needsReason: false,
    label: 'Confirm class',
  },
  delay: {
    to: 'POSTPONED',
    lecturerFrom: ['SCHEDULED', 'CONFIRMED', 'UNCONFIRMED'],
    adminFrom: ['SCHEDULED', 'CONFIRMED', 'UNCONFIRMED'],
    lecturerPermission: 'class_sessions.delay',
    adminPermission: 'class_sessions.delay',
    needsReason: true,
    label: 'Report a delay',
  },
  start: {
    to: 'ACTIVE',
    lecturerFrom: NOT_STARTED,
    adminFrom: [],
    lecturerPermission: 'class_sessions.start',
    needsReason: false,
    label: 'Start class',
  },
  end: {
    to: 'COMPLETED',
    lecturerFrom: ['ACTIVE', 'INTERRUPTED'],
    adminFrom: ['INTERRUPTED'],
    lecturerPermission: 'class_sessions.start',
    adminPermission: 'class_sessions.suspend',
    needsReason: false,
    label: 'End class',
  },
  interrupt: {
    to: 'INTERRUPTED',
    lecturerFrom: ['ACTIVE'],
    adminFrom: ['ACTIVE'],
    lecturerPermission: 'class_sessions.start',
    adminPermission: 'class_sessions.suspend',
    needsReason: true,
    label: 'Report an interruption',
  },
  resume: {
    to: 'ACTIVE',
    lecturerFrom: ['INTERRUPTED'],
    adminFrom: [],
    lecturerPermission: 'class_sessions.start',
    needsReason: false,
    label: 'Resume class',
  },
  cancel: {
    to: 'CANCELLED',
    lecturerFrom: NOT_STARTED,
    adminFrom: [...NOT_STARTED, 'SUSPENDED'],
    lecturerPermission: 'class_sessions.cancel',
    adminPermission: 'class_sessions.cancel',
    needsReason: false,
    label: 'Cancel class',
  },
  suspend: {
    to: 'SUSPENDED',
    lecturerFrom: [],
    adminFrom: NOT_STARTED,
    adminPermission: 'class_sessions.suspend',
    needsReason: true,
    label: 'Put on hold',
  },
  liftHold: {
    to: 'SCHEDULED',
    lecturerFrom: [],
    adminFrom: ['SUSPENDED'],
    adminPermission: 'class_sessions.suspend',
    needsReason: true,
    label: 'Lift hold',
  },
  void: {
    to: 'CANCELLED',
    lecturerFrom: [],
    adminFrom: ['ACTIVE', 'INTERRUPTED', 'COMPLETED'],
    adminPermission: 'class_sessions.void',
    needsReason: true,
    label: 'Void class',
  },
  reinstate: {
    to: 'SCHEDULED',
    lecturerFrom: [],
    adminFrom: ['CANCELLED'],
    adminPermission: 'class_sessions.void',
    needsReason: true,
    label: 'Reinstate class',
  },
  /** Applied only through an approved reschedule request or a direct reschedule (D-11). */
  reschedule: {
    to: 'RESCHEDULED',
    lecturerFrom: [],
    adminFrom: [...NOT_STARTED, 'SUSPENDED'],
    adminPermission: 'class_sessions.reschedule',
    needsReason: true,
    label: 'Reschedule class',
  },
  // Review decisions (CLASS_MONITORING.md §7). "Cancelled" and "rescheduled" use cancel and reschedule.
  reviewHeld: {
    to: 'COMPLETED',
    lecturerFrom: [],
    adminFrom: ['UNDER_REVIEW'],
    adminPermission: 'class_reviews.decide',
    needsReason: true,
    label: 'Decide: the class was held',
  },
  reviewPostpone: {
    to: 'POSTPONED',
    lecturerFrom: [],
    adminFrom: ['UNDER_REVIEW'],
    adminPermission: 'class_reviews.decide',
    needsReason: true,
    label: 'Decide: postponed',
  },
  reviewNoAction: {
    to: 'SCHEDULED',
    lecturerFrom: [],
    adminFrom: ['UNDER_REVIEW'],
    adminPermission: 'class_reviews.decide',
    needsReason: true,
    label: 'Decide: no action needed',
  },
  /** "No action needed" for a class the lecturer had confirmed: it returns to CONFIRMED. */
  reviewNoActionConfirmed: {
    to: 'CONFIRMED',
    lecturerFrom: [],
    adminFrom: ['UNDER_REVIEW'],
    adminPermission: 'class_reviews.decide',
    needsReason: true,
    label: 'Decide: no action needed',
  },
  openReview: {
    to: 'UNDER_REVIEW',
    lecturerFrom: [],
    adminFrom: ['SCHEDULED', 'CONFIRMED', 'POSTPONED', 'UNCONFIRMED'],
    adminPermission: 'class_reviews.decide',
    needsReason: true,
    label: 'Open a review',
  },
} as const satisfies Record<string, ClassAction>;

export type ClassActionName = keyof typeof CLASS_ACTIONS;

export const CANCEL_REASONS = [
  'LECTURER_UNAVAILABLE',
  'ILLNESS',
  'OFFICIAL_DUTY',
  'VENUE_UNAVAILABLE',
  'INSTITUTION_EVENT',
  'PUBLIC_HOLIDAY',
  'EMERGENCY',
  'LECTURER_ABSENT_NO_NOTICE',
  'OTHER',
] as const;

/** Only administrators may record that a lecturer was absent without notice. */
export const ADMIN_ONLY_CANCEL_REASONS = ['LECTURER_ABSENT_NO_NOTICE'] as const;

/** Rules on timing, in minutes (CLASS_LIFECYCLE.md §4). */
export const LIFECYCLE_TIMING = {
  /** Start class becomes available this long before the scheduled start. */
  startOpensBeforeMinutes: 15,
  /** A delayed class must still leave at least this long before the scheduled end. */
  minimumRemainingAfterDelayMinutes: 30,
  /** A class still running this long after its scheduled end is ended by the system (AUTO_ENDED). */
  autoEndAfterMinutes: 30,
} as const;

/**
 * Whether the clock alone still allows an action, so the apps can hide buttons that could only be
 * refused (found in the 2026-11-28 phone test: "Start class" offered days after a class ended). The
 * server checks the same rules itself (ClassEventService.changesFor, and opening attendance); this is
 * only for showing buttons. apps/api/test/class-lifecycle.test.ts checks start and delay against the server.
 */
export function timeAllows(
  action: ClassActionName | 'openAttendance',
  session: { scheduledStart: Date | string; scheduledEnd: Date | string },
  now: Date,
): boolean {
  const start = new Date(session.scheduledStart).getTime();
  const end = new Date(session.scheduledEnd).getTime();
  const t = now.getTime();
  const MIN = 60_000;
  switch (action) {
    case 'start':
      return t >= start - LIFECYCLE_TIMING.startOpensBeforeMinutes * MIN && t < end;
    case 'openAttendance':
    case 'resume':
    case 'liftHold':
    case 'reinstate':
      return t < end;
    case 'delay':
    case 'reviewPostpone': {
      // The smallest whole-minute delay (5 to 240) that is still in the future must leave the
      // minimum time before the end.
      const minutes = Math.max(5, Math.floor((t - start) / MIN) + 1);
      return (
        minutes <= 240 &&
        start + minutes * MIN <= end - LIFECYCLE_TIMING.minimumRemainingAfterDelayMinutes * MIN
      );
    }
    case 'reviewHeld':
      return t >= start;
    default:
      return true;
  }
}

const NoteSchema = z.string().trim().min(5, 'explain briefly (at least 5 characters)').max(500);

export const DelayClassSchema = z.strictObject({
  minutes: z.number().int().min(5).max(240),
  reason: ReasonSchema,
});

export const CancelClassSchema = z
  .strictObject({ reasonCode: z.enum(CANCEL_REASONS), note: NoteSchema.optional() })
  .refine((v) => v.reasonCode !== 'OTHER' || v.note, {
    path: ['note'],
    message: 'is required when the reason is "Other"',
  });

export const VoidClassSchema = z.strictObject({
  reasonCode: z.enum(CANCEL_REASONS).default('OTHER'),
  reason: ReasonSchema,
});

export const ClassReasonSchema = z.strictObject({ reason: ReasonSchema });

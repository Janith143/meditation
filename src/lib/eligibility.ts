export type CourseType = "10-day" | "20-day" | "30-day" | "Dhamma Sewa";

export interface EnrollmentRecord {
  courseType: string;
  completedAt: Date | null;
}

export interface EligibilityResult {
  eligibleCourses: CourseType[];
  waitingPeriodActive: boolean;
  daysUntilEligible: number;
  lastCompletionDate: string | null;
  completed10DayCount: number;
  completed20DayCount: number;
  completed30DayCount: number;
}

export const WAITING_PERIOD_DAYS = 10;

export interface EligibilityInput {
  completed10DayCount: number;
  completed20DayCount: number;
  completed30DayCount: number;
  /** Date of the most recently completed course, or null if the applicant has never completed one. */
  lastCompletionDate: Date | null;
  /** Injectable "now" for deterministic testing; defaults to the current time. */
  now?: Date;
}

/**
 * The single source of truth for course-eligibility rules.
 * Both the server (from DB enrollments) and the client (from self-reported counts)
 * must call this so the two can never drift apart.
 */
export function computeEligibility(input: EligibilityInput): EligibilityResult {
  const {
    completed10DayCount,
    completed20DayCount,
    completed30DayCount,
    lastCompletionDate,
    now = new Date(),
  } = input;

  // Never completed a course → brand-new student, only the 10-day is open.
  if (!lastCompletionDate) {
    return {
      eligibleCourses: ["10-day"],
      waitingPeriodActive: false,
      daysUntilEligible: 0,
      lastCompletionDate: null,
      completed10DayCount,
      completed20DayCount,
      completed30DayCount,
    };
  }

  const daysSinceLastCompletion = Math.floor(
    (now.getTime() - lastCompletionDate.getTime()) / (1000 * 3600 * 24)
  );
  const hasWaited = daysSinceLastCompletion >= WAITING_PERIOD_DAYS;
  const daysUntilEligible = hasWaited ? 0 : WAITING_PERIOD_DAYS - daysSinceLastCompletion;

  const base: Omit<EligibilityResult, "eligibleCourses"> = {
    waitingPeriodActive: !hasWaited,
    daysUntilEligible,
    lastCompletionDate: lastCompletionDate.toISOString(),
    completed10DayCount,
    completed20DayCount,
    completed30DayCount,
  };

  // Returning student still inside the waiting window → service only.
  if (!hasWaited) {
    return { ...base, eligibleCourses: ["Dhamma Sewa"] };
  }

  const eligible: CourseType[] = ["10-day", "Dhamma Sewa"];
  if (completed10DayCount >= 5) eligible.push("20-day");
  if (completed10DayCount >= 6 && completed20DayCount >= 1) eligible.push("30-day");

  return { ...base, eligibleCourses: eligible };
}

/** Server helper: reduce raw enrollment rows into eligibility inputs, then apply the shared rules. */
export function calculateEligibility(enrollments: EnrollmentRecord[]): EligibilityResult {
  const completed = enrollments.filter((e) => e.completedAt !== null);

  let completed10Day = 0;
  let completed20Day = 0;
  let completed30Day = 0;
  let lastCompletionDate: Date | null = null;

  for (const e of completed) {
    if (e.courseType === "10-day") completed10Day++;
    if (e.courseType === "20-day") completed20Day++;
    if (e.courseType === "30-day") completed30Day++;

    const d = new Date(e.completedAt!);
    if (!lastCompletionDate || d > lastCompletionDate) lastCompletionDate = d;
  }

  return computeEligibility({
    completed10DayCount: completed10Day,
    completed20DayCount: completed20Day,
    completed30DayCount: completed30Day,
    lastCompletionDate,
  });
}

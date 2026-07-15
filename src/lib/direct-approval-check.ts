/**
 * Returns true if the course type qualifies for direct auto-approval
 * without teacher or admin intervention (10-Day, Dhamma Sewa, and Satipatthana).
 * This function is pure and safe to use in both client and server components.
 */
export function isDirectlyApprovedCourse(courseType?: string | null): boolean {
  if (!courseType) return false;
  const normalized = courseType.toLowerCase().trim();
  return (
    normalized === "10-day" ||
    normalized === "10 days" ||
    normalized === "10 day" ||
    normalized === "10-days" ||
    normalized === "dhamma sewa" ||
    normalized === "damma sewa" ||
    normalized === "dhamma service" ||
    normalized === "service" ||
    normalized === "satipatthana" ||
    normalized === "sathipattana" ||
    normalized === "satipattana" ||
    normalized === "sathipatthana"
  );
}

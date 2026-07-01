import { validatePhone } from "./phone-validation";

export interface SubmissionData {
  courseId?: string | null;
  personalInfo: Record<string, unknown>;
  familyInfo: Record<string, unknown>;
  occupationalInfo: Record<string, unknown>;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * Server-side enforcement of the rules the apply form checks in the browser.
 * The client can be bypassed, so submission (status → PENDING) is re-validated here.
 * Returns an error message, or null if the submission is valid.
 */
export function validateSubmission(data: SubmissionData): string | null {
  const p = data.personalInfo || {};
  const f = data.familyInfo || {};
  const o = data.occupationalInfo || {};

  if (!data.courseId) {
    return "A course must be selected before submitting.";
  }

  // Identity — required fields
  const requiredPersonal: [string, string][] = [
    ["firstName", "First name"],
    ["lastName", "Last name"],
    ["dateOfBirth", "Date of birth"],
    ["gender", "Gender"],
    ["nationality", "Nationality"],
    ["passportOrNIC", "Passport / NIC number"],
    ["address", "Address"],
    ["city", "City"],
    ["country", "Country"],
    ["phoneNumber", "Phone number"],
    ["email", "Email"],
    ["emergencyContact", "Emergency contact name"],
    ["emergencyPhone", "Emergency contact phone"],
  ];
  for (const [key, label] of requiredPersonal) {
    if (!str(p[key])) return `${label} is required.`;
  }

  // Age 18–80
  const dob = new Date(str(p.dateOfBirth));
  if (isNaN(dob.getTime())) return "A valid date of birth is required.";
  const age = Math.floor((Date.now() - dob.getTime()) / 3.15576e10);
  if (age < 18 || age > 80) {
    return "Applicant must be between 18 and 80 years of age.";
  }

  // Phone validity
  if (!validatePhone(str(p.phoneNumber))) return "A valid phone number is required.";
  if (!validatePhone(str(p.emergencyPhone))) return "A valid emergency phone number is required.";

  // Next of kin
  if (!str(f.nextOfKinName) || !str(f.nextOfKinRelationship) || !str(f.nextOfKinContact)) {
    return "Next of kin details are required.";
  }

  // Declarations
  if (o.disciplineDeclaration !== true || o.finalInstructions !== true) {
    return "Both declarations must be accepted before submitting.";
  }

  return null;
}

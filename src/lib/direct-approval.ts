import { prisma } from "./prisma";
import { sendSMS, buildApprovalSMS } from "./sms";
import { isDirectlyApprovedCourse } from "./direct-approval-check";

export { isDirectlyApprovedCourse };

/**
 * Processes immediate, direct approval for applications to direct-approval courses.
 * Bypasses teacher assignment and review stages, updates status to APPROVED,
 * records a system audit review, increments enrollment, and sends confirmation SMS.
 */
export async function processDirectApproval(applicationId: string) {
  const updatedApplication = await prisma.application.update({
    where: { id: applicationId },
    data: {
      status: "APPROVED",
      currentReviewStage: "COMPLETED",
      submittedAt: new Date(),
    },
    include: { user: true, course: true },
  });

  // Record audit trail in Review table
  await prisma.review.create({
    data: {
      applicationId,
      reviewerId: null,
      reviewerRole: "SYSTEM",
      decision: "APPROVED",
      remarks: "Automatically approved by system (Direct Approval Course: no teacher or admin approval required).",
      reviewedAt: new Date(),
    },
  });

  let startDate = "TBD";
  let center = "TBD";

  if (updatedApplication.courseId) {
    const schedule = await prisma.courseSchedule.findUnique({
      where: { id: updatedApplication.courseId },
    });

    if (schedule) {
      startDate = schedule.startDate || "TBD";
      center = schedule.centerName || center;

      await prisma.courseSchedule.update({
        where: { id: schedule.id },
        data: { enrolled: { increment: 1 } },
      });
    }
  }

  const phone = updatedApplication.user?.phoneNumber;
  if (phone) {
    const smsMessage = buildApprovalSMS(
      "Dhamma Administration",
      center,
      startDate,
      updatedApplication.course?.itemsToBring || "White clothing, personal toiletries, meditation cushion"
    );
    await sendSMS(phone, smsMessage);
  }

  return updatedApplication;
}

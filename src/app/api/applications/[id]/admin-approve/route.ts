import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromCookie } from "@/lib/auth";
import { sendSMS, buildApprovalSMS } from "@/lib/sms";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = getUserFromCookie(req.headers.get("cookie"));
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized. Admin privileges required." }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const { teacherChecks } = body || {};

    const application = await prisma.application.findUnique({
      where: { id },
      include: { user: true, reviews: true, course: true }
    });

    if (!application) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    if (application.status === "APPROVED") {
      return NextResponse.json({ error: "Application is already approved." }, { status: 400 });
    }

    // Check if teachers are assigned
    if (!application.newTeacherId || !application.areaTeacherId) {
      return NextResponse.json({ error: "New Teacher and Area Teacher must be assigned before approval." }, { status: 400 });
    }

    // Verify whether each assigned teacher has already approved in reviews OR is checked via teacherChecks
    const reviews = application.reviews || [];
    const isApprovedOnline = (teacherId?: string | null) => {
      if (!teacherId) return true;
      return reviews.some((r: any) => r.reviewerId === teacherId && r.decision === "APPROVED");
    };

    const prevChecked = !application.previousTeacherId || isApprovedOnline(application.previousTeacherId) || Boolean(teacherChecks?.prev);
    const newChecked = isApprovedOnline(application.newTeacherId) || Boolean(teacherChecks?.new);
    const areaChecked = isApprovedOnline(application.areaTeacherId) || Boolean(teacherChecks?.area);

    if (!prevChecked || !newChecked || !areaChecked) {
      return NextResponse.json({
        error: "All assigned teachers (Previous, New, and Area Teacher) must be checked before admin approval."
      }, { status: 400 });
    }

    // Record audit entries for any teacher whose approval was verified offline by the Admin (not already in reviews)
    if (application.previousTeacherId && teacherChecks?.prev && !isApprovedOnline(application.previousTeacherId)) {
      await prisma.review.create({
        data: {
          applicationId: id,
          reviewerId: application.previousTeacherId,
          reviewerRole: "TEACHER",
          decision: "APPROVED",
          remarks: "Approved via Admin verification check (Offline/Direct confirmation recorded by Admin).",
          reviewedAt: new Date(),
        }
      });
    }

    if (application.newTeacherId && teacherChecks?.new && !isApprovedOnline(application.newTeacherId)) {
      await prisma.review.create({
        data: {
          applicationId: id,
          reviewerId: application.newTeacherId,
          reviewerRole: "TEACHER",
          decision: "APPROVED",
          remarks: "Approved via Admin verification check (Offline/Direct confirmation recorded by Admin).",
          reviewedAt: new Date(),
        }
      });
    }

    if (application.areaTeacherId && teacherChecks?.area && !isApprovedOnline(application.areaTeacherId)) {
      await prisma.review.create({
        data: {
          applicationId: id,
          reviewerId: application.areaTeacherId,
          reviewerRole: "TEACHER",
          decision: "APPROVED",
          remarks: "Approved via Admin verification check (Offline/Direct confirmation recorded by Admin).",
          reviewedAt: new Date(),
        }
      });
    }

    // Record the Admin's final approval in Review table
    await prisma.review.create({
      data: {
        applicationId: id,
        reviewerId: user.userId,
        reviewerRole: "ADMIN",
        decision: "APPROVED",
        remarks: "Final approval granted by Admin after verifying all assigned teacher checks.",
        reviewedAt: new Date(),
      }
    });

    // Update application status to APPROVED
    const updatedApplication = await prisma.application.update({
      where: { id },
      data: {
        status: "APPROVED",
        currentReviewStage: "COMPLETED",
      },
      include: { user: true, reviews: true, course: true }
    });

    // Increment CourseSchedule enrollment and send approval SMS
    let startDate = "TBD";
    let center = "TBD";

    if (updatedApplication.courseId) {
      const schedule = await prisma.courseSchedule.findUnique({
        where: { id: updatedApplication.courseId }
      });

      if (schedule) {
        startDate = schedule.startDate || "TBD";
        center = schedule.centerName || center;

        await prisma.courseSchedule.update({
          where: { id: schedule.id },
          data: { enrolled: { increment: 1 } }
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

    return NextResponse.json({ success: true, application: updatedApplication });
  } catch (error) {
    console.error("Admin approval error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

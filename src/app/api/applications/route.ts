import { NextRequest, NextResponse } from "next/server";
import { getUserFromCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendSMS, buildSubmissionSMS } from "@/lib/sms";
import { validateSubmission } from "@/lib/application-validation";
import { isDirectlyApprovedCourse, processDirectApproval } from "@/lib/direct-approval";

function safeParse(json: string | null | undefined): Record<string, unknown> {
  try { return JSON.parse(json || "{}"); } catch { return {}; }
}

async function notifySubmission(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { phoneNumber: true } });
  if (u?.phoneNumber) await sendSMS(u.phoneNumber, buildSubmissionSMS());
}

export async function POST(req: NextRequest) {
  try {
    const payload = getUserFromCookie(req.headers.get("cookie"));
    if (!payload) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const body = await req.json();
    const {
      courseId,
      courseType,
      personalInfo,
      medicalInfo,
      familyInfo,
      occupationalInfo,
      courseHistory,
      pdfDownloaded,
      status,
      targetUserId
    } = body;

    const effectiveUserId = (payload.role === "ADMIN" && targetUserId) ? targetUserId : payload.userId;

    // Save personal info to user profile for prefilling in the future
    if (personalInfo) {
      await prisma.user.update({
        where: { id: effectiveUserId },
        data: {
          personalInfo: JSON.stringify(personalInfo)
        }
      });
    }

    // Check if it's a draft update or new submission
    if (body.id) {
      // It's an update to an existing application (e.g. from DRAFT to PENDING)
      const prior = await prisma.application.findUnique({ where: { id: body.id } });

      // Ownership check: a student may only modify their own application, unless Admin
      if (!prior || (prior.userId !== payload.userId && payload.role !== "ADMIN")) {
        return NextResponse.json({ error: "Not found or unauthorized" }, { status: 404 });
      }

      // Server-side re-validation on transition into PENDING (client checks can be bypassed).
      if (status === "PENDING" && prior.status !== "PENDING") {
        const validationError = validateSubmission({
          courseId: courseId !== undefined ? courseId : prior.courseId,
          personalInfo: personalInfo ?? safeParse(prior.personalInfo),
          familyInfo: familyInfo ?? safeParse(prior.familyInfo),
          occupationalInfo: occupationalInfo ?? safeParse(prior.occupationalInfo),
        });
        if (validationError) {
          return NextResponse.json({ error: validationError }, { status: 400 });
        }
      }

      const updated = await prisma.application.update({
        where: { id: body.id },
        data: {
          courseId: courseId !== undefined ? courseId || null : undefined,
          courseType: courseType || undefined,
          personalInfo: personalInfo ? JSON.stringify(personalInfo) : undefined,
          medicalInfo: medicalInfo ? JSON.stringify(medicalInfo) : undefined,
          familyInfo: familyInfo ? JSON.stringify(familyInfo) : undefined,
          occupationalInfo: occupationalInfo ? JSON.stringify(occupationalInfo) : undefined,
          courseHistory: courseHistory ? courseHistory : undefined,
          status: status || "PENDING",
          pdfDownloaded: pdfDownloaded !== undefined ? pdfDownloaded : undefined,
          submittedAt: status === "PENDING" ? new Date() : undefined,
        }
      });

      // Notify on transition into PENDING (avoid duplicate SMS on repeated saves)
      if (status === "PENDING" && prior?.status !== "PENDING") {
        const targetCourseType = courseType || prior.courseType;
        if (isDirectlyApprovedCourse(targetCourseType)) {
          const autoApproved = await processDirectApproval(body.id);
          return NextResponse.json({ application: autoApproved });
        }
        await notifySubmission(effectiveUserId);
      }

      return NextResponse.json({ application: updated });
    }

    // Server-side re-validation if a brand-new application is submitted directly.
    if (status === "PENDING") {
      const validationError = validateSubmission({
        courseId: courseId || null,
        personalInfo: personalInfo || {},
        familyInfo: familyInfo || {},
        occupationalInfo: occupationalInfo || {},
      });
      if (validationError) {
        return NextResponse.json({ error: validationError }, { status: 400 });
      }
    }

    // Creating a new application
    const application = await prisma.application.create({
      data: {
        userId: effectiveUserId,
        courseId: courseId || null,
        courseType: courseType || "10-day",
        personalInfo: JSON.stringify(personalInfo || {}),
        medicalInfo: JSON.stringify(medicalInfo || {}),
        familyInfo: JSON.stringify(familyInfo || {}),
        occupationalInfo: JSON.stringify(occupationalInfo || {}),
        courseHistory: courseHistory || "[]",
        status: status || "PENDING",
        pdfDownloaded: pdfDownloaded || false,
        submittedAt: status === "PENDING" ? new Date() : null,
      }
    });

    if (status === "PENDING") {
      const targetCourseType = courseType || "10-day";
      if (isDirectlyApprovedCourse(targetCourseType)) {
        const autoApproved = await processDirectApproval(application.id);
        return NextResponse.json({ application: autoApproved });
      }
      await notifySubmission(effectiveUserId);
    }

    return NextResponse.json({ application });
  } catch (error) {
    console.error("Application create error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const payload = getUserFromCookie(req.headers.get("cookie"));
    if (!payload) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    let whereClause: any = {};
    if (payload.role === "STUDENT") {
      whereClause = { userId: payload.userId };
    } else if (payload.role === "ADMIN") {
      const targetUserId = req.nextUrl.searchParams.get("targetUserId");
      if (targetUserId) {
        whereClause = { userId: targetUserId };
      }
    } else if (payload.role === "TEACHER") {
      whereClause = {
        OR: [
          { previousTeacherId: payload.userId },
          { newTeacherId: payload.userId },
          { areaTeacherId: payload.userId },
          { reviews: { some: { reviewerId: payload.userId } } },
          { course: { teacherId: payload.userId } },
          {
            AND: [
              { status: "APPROVED" },
              {
                courseType: {
                  in: [
                    "10-day", "10 days", "10-days",
                    "Dhamma Sewa", "service", "Dhamma Service",
                    "satipatthana", "sathipattana", "Satipattana", "Satipatthana"
                  ]
                }
              }
            ]
          }
        ]
      };
    }

    const applications = await prisma.application.findMany({
      where: whereClause,
      include: {
        course: true,
        user: true,
        reviews: true
      },
      orderBy: { createdAt: "desc" }
    });

    const formattedApps = applications.map((app) => {
      let pInfo = {};
      let mInfo = {};
      let fInfo = {};
      let oInfo = {};
      
      try { pInfo = JSON.parse(app.personalInfo || "{}"); } catch(e) {}
      try { mInfo = JSON.parse(app.medicalInfo || "{}"); } catch(e) {}
      try { fInfo = JSON.parse(app.familyInfo || "{}"); } catch(e) {}
      try { oInfo = JSON.parse(app.occupationalInfo || "{}"); } catch(e) {}

      let displayStatus = app.status;
      if (payload.role === "TEACHER" && app.status === "UNDER_REVIEW") {
        const teacherApproved = app.reviews.some((r: any) => r.reviewerId === payload.userId && r.decision === "APPROVED");
        if (teacherApproved) {
          displayStatus = "APPROVED";
        }
      }

      return {
        ...app,
        status: displayStatus,
        firstName: app.user?.name?.split(" ")[0] || "",
        lastName: app.user?.name?.split(" ").slice(1).join(" ") || "",
        phoneNumber: app.user?.phoneNumber || "",
        centerName: app.course?.centerName || "",
        ...pInfo,
        ...mInfo,
        ...fInfo,
        ...oInfo,
        idPassportNumber: (pInfo as any).passportOrNIC || app.user?.idPassportNumber || "",
        email: (pInfo as any).email || "",
      };
    });

    return NextResponse.json({ applications: formattedApps });
  } catch (error) {
    console.error("Application get error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

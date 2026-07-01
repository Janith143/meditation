import { NextRequest, NextResponse } from "next/server";
import { getUserFromCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendSMS, buildSubmissionSMS } from "@/lib/sms";
import { validateSubmission } from "@/lib/application-validation";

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
      status
    } = body;

    // Save personal info to user profile for prefilling in the future
    if (personalInfo) {
      await prisma.user.update({
        where: { id: payload.userId },
        data: {
          personalInfo: JSON.stringify(personalInfo)
        }
      });
    }

    // Check if it's a draft update or new submission
    if (body.id) {
      // It's an update to an existing application (e.g. from DRAFT to PENDING)
      const prior = await prisma.application.findUnique({ where: { id: body.id } });

      // Ownership check: a student may only modify their own application.
      if (!prior || prior.userId !== payload.userId) {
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
        await notifySubmission(payload.userId);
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
        userId: payload.userId,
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
      await notifySubmission(payload.userId);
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
    } else if (payload.role === "TEACHER") {
      whereClause = {
        OR: [
          { currentReviewStage: "PENDING_PREVIOUS", previousTeacherId: payload.userId },
          { currentReviewStage: "PENDING_NEW", newTeacherId: payload.userId },
          { currentReviewStage: "PENDING_AREA", areaTeacherId: payload.userId },
          { reviews: { some: { reviewerId: payload.userId } } }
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
        email: app.user?.idPassportNumber || "",
        phoneNumber: app.user?.phoneNumber || "",
        centerName: app.course?.centerName || "",
        ...pInfo,
        ...mInfo,
        ...fInfo,
        ...oInfo,
      };
    });

    return NextResponse.json({ applications: formattedApps });
  } catch (error) {
    console.error("Application get error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const payload = getUserFromCookie(req.headers.get("cookie"));
    if (!payload) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const body = await req.json();
    const url = new URL(req.url);
    const id = url.pathname.split("/").pop(); // This won't work perfectly for PATCH /api/applications without ID in URL. Wait, the requested route is `PATCH /api/applications/[id]`. I should create `src/app/api/applications/[id]/route.ts` instead.
    
    return NextResponse.json({ error: "Not implemented here" }, { status: 500 });
  } catch (e) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}


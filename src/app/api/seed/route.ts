import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    // Seeding creates the initial ADMIN account, so it must never be openly callable.
    // Require a secret token; if SEED_SECRET is unset, seeding is disabled entirely.
    const configured = process.env.SEED_SECRET;
    const provided = req.headers.get("x-seed-secret");
    if (!configured || provided !== configured) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // The initial admin is configurable via env so production doesn't rely on a
    // publicly-known default phone number. Set these before seeding in production.
    const adminId = process.env.SEED_ADMIN_ID || "ADMIN-1";
    const adminPhone = process.env.SEED_ADMIN_PHONE || "+94771234567";
    const adminName = process.env.SEED_ADMIN_NAME || "Dhamma Admin";

    await prisma.user.upsert({
      where: { idPassportNumber: adminId },
      update: {},
      create: {
        idPassportNumber: adminId,
        phoneNumber: adminPhone,
        name: adminName,
        role: "ADMIN",
      },
    });

    // Optional sample courses (only if none exist yet) so the admin has something to see.
    const existingSchedules = await prisma.courseSchedule.count();
    if (existingSchedules === 0) {
      await prisma.courseSchedule.createMany({
        data: [
          { courseType: "10-day", centerName: "Dhamma Maneeratta", startDate: "2026-06-01", endDate: "2026-06-12", capacity: 60 },
          { courseType: "10-day", centerName: "Dhamma Mowbray", startDate: "2026-07-01", endDate: "2026-07-12", capacity: 40 },
          { courseType: "20-day", centerName: "Dhamma Maneeratta", startDate: "2026-08-01", endDate: "2026-08-22", capacity: 30 },
        ],
      });
    }

    return NextResponse.json({
      message: "Seed complete.",
      admin: {
        idPassportNumber: adminId,
        phone: adminPhone,
        note: "Log in with this ID + phone to set the admin password on first login. Then add teachers from the admin panel.",
      },
    });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: "Seed failed" }, { status: 500 });
  }
}

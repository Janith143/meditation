import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Cleaning up entire database...");

  // Delete all records in foreign-key dependency order
  await prisma.review.deleteMany({});
  await prisma.application.deleteMany({});
  await prisma.courseEnrollment.deleteMany({});
  await prisma.smsLog.deleteMany({});
  await prisma.courseSchedule.deleteMany({});
  await prisma.user.deleteMany({});

  console.log("Database cleared successfully!");

  // Create only the Admin Account with a pre-hashed password so you can log in immediately
  const adminPasswordHash = await bcrypt.hash("dhamma123", 10);

  const admin = await prisma.user.create({
    data: {
      idPassportNumber: "ADMIN-1",
      phoneNumber: "+94771234567",
      name: "Dhamma Admin",
      role: "ADMIN",
      passwordHash: adminPasswordHash,
      country: "Sri Lanka",
      address: "Meditation Center Administration",
    },
  });

  // Create initial Course Schedules so the application form has active courses to select
  await prisma.courseSchedule.createMany({
    data: [
      {
        courseType: "10-day",
        centerName: "Dhamma Maneeratta",
        startDate: "2026-06-01",
        endDate: "2026-06-12",
        capacity: 60,
        status: "OPEN",
      },
      {
        courseType: "20-day",
        centerName: "Dhamma Maneeratta",
        startDate: "2026-08-01",
        endDate: "2026-08-22",
        capacity: 30,
        status: "OPEN",
      },
      {
        courseType: "30-day",
        centerName: "Dhamma Maneeratta",
        startDate: "2026-09-01",
        endDate: "2026-10-01",
        capacity: 20,
        status: "OPEN",
      },
    ],
  });

  console.log("\n=======================================================");
  console.log("DATABASE RESET & ADMIN SETUP COMPLETE!");
  console.log("=======================================================");
  console.log("You can now log in immediately with:");
  console.log("👉 ID / Passport: ADMIN-1");
  console.log("👉 Password:      dhamma123");
  console.log("=======================================================\n");
}

main()
  .catch((e) => {
    console.error("Error resetting database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

// Wipes all rows from every table (schema is kept). Run this ONCE before going live
// to clear any test data. It does NOT drop tables — run `npx prisma db push` for that.
//
//   node scripts/reset-db.mjs
//
// After wiping, create your admin by calling the guarded seed endpoint:
//   curl -X POST -H "x-seed-secret: <SEED_SECRET>" https://meditation.clzz.lk/api/seed
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.review.deleteMany({});
  await prisma.application.deleteMany({});
  await prisma.courseEnrollment.deleteMany({});
  await prisma.smsLog.deleteMany({});
  await prisma.courseSchedule.deleteMany({});
  await prisma.user.deleteMany({});

  const counts = {
    users: await prisma.user.count(),
    applications: await prisma.application.count(),
    courses: await prisma.courseSchedule.count(),
    reviews: await prisma.review.count(),
    enrollments: await prisma.courseEnrollment.count(),
    sms: await prisma.smsLog.count(),
  };
  console.log("Database wiped clean. Row counts now:", counts);
}

main()
  .catch((e) => {
    console.error("Reset failed:", e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

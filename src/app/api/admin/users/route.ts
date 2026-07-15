import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromCookie } from "@/lib/auth";
import { hashPassword } from "@/lib/password";

export async function GET(req: NextRequest) {
  try {
    const user = getUserFromCookie(req.headers.get("cookie"));
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        phoneNumber: true,
        idPassportNumber: true,
        role: true,
        country: true,
        address: true,
        personalInfo: true,
        createdAt: true,
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Users fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = getUserFromCookie(req.headers.get("cookie"));
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const { name, idPassportNumber, phoneNumber, role, country, address, password, personalInfo } = body;

    if (!idPassportNumber || !idPassportNumber.trim()) {
      return NextResponse.json({ error: "ID or Passport Number is required" }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { idPassportNumber: idPassportNumber.trim() } });
    if (existingUser) {
      return NextResponse.json({ error: "ID/Passport number already registered" }, { status: 400 });
    }

    const passwordHash = await hashPassword(password || "dhamma123");

    const newUser = await prisma.user.create({
      data: {
        name: name || "Student",
        idPassportNumber: idPassportNumber.trim(),
        phoneNumber: phoneNumber || "",
        country: country || "Sri Lanka",
        address: address || "",
        passwordHash,
        role: role || "STUDENT",
        personalInfo: personalInfo ? (typeof personalInfo === "string" ? personalInfo : JSON.stringify(personalInfo)) : "{}",
      },
    });

    return NextResponse.json({ success: true, user: newUser, userId: newUser.id });
  } catch (error) {
    console.error("User create error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = getUserFromCookie(req.headers.get("cookie"));
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const { userId, role, name, phoneNumber, idPassportNumber, country, address, password, personalInfo } = body;

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

    const dataToUpdate: any = {};
    if (role !== undefined) dataToUpdate.role = role;
    if (name !== undefined) dataToUpdate.name = name;
    if (phoneNumber !== undefined) dataToUpdate.phoneNumber = phoneNumber;
    if (idPassportNumber !== undefined) dataToUpdate.idPassportNumber = idPassportNumber;
    if (country !== undefined) dataToUpdate.country = country;
    if (address !== undefined) dataToUpdate.address = address;
    if (password !== undefined && password.trim().length > 0) {
      dataToUpdate.passwordHash = await hashPassword(password);
    }
    if (personalInfo !== undefined) {
      dataToUpdate.personalInfo = typeof personalInfo === "string" ? personalInfo : JSON.stringify(personalInfo);
    }

    if (Object.keys(dataToUpdate).length > 0) {
      await prisma.user.update({
        where: { id: userId },
        data: dataToUpdate,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("User update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

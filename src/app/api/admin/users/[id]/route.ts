import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromCookie } from "@/lib/auth";
import { hashPassword } from "@/lib/password";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = getUserFromCookie(req.headers.get("cookie"));
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;
    const targetUser = await prisma.user.findUnique({
      where: { id },
      include: {
        applications: {
          orderBy: { createdAt: "desc" }
        }
      }
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: targetUser, applications: targetUser.applications });
  } catch (error) {
    console.error("Single user fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = getUserFromCookie(req.headers.get("cookie"));
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const { name, phoneNumber, idPassportNumber, country, address, password, personalInfo, role } = body;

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

    const updatedUser = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
    });

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error("Single user update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

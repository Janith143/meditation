import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateToken } from "@/lib/auth";
import { hashPassword, isStrongEnough, verifyPassword, MIN_PASSWORD_LENGTH } from "@/lib/password";
import { parsePhoneNumberWithError } from "libphonenumber-js";

export async function POST(req: NextRequest) {
  try {
    const { idPassportNumber, phone, password } = await req.json();

    if (!idPassportNumber || !password) {
      return NextResponse.json({ error: "Missing credentials" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { idPassportNumber },
    });

    if (!user) {
      return NextResponse.json({ error: "No account found" }, { status: 401 });
    }

    if (user.passwordHash) {
      // Normal login: password required.
      const ok = await verifyPassword(password, user.passwordHash);
      if (!ok) {
        return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
      }
    } else {
      // Legacy account (never set a password): one-time bootstrap.
      // Require the registered phone to prove identity, then set the chosen password.
      if (!phone) {
        return NextResponse.json(
          { error: "First-time login: please enter your registered phone number to set a password.", needsPhone: true },
          { status: 401 }
        );
      }
      if (!isStrongEnough(password)) {
        return NextResponse.json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` }, { status: 400 });
      }

      let parsedPhone = phone;
      try {
        const phoneNumber = parsePhoneNumberWithError(phone);
        if (phoneNumber.isValid()) parsedPhone = phoneNumber.number;
      } catch {
        // fall through to exact-match comparison
      }

      const normalize = (p: string) => p.replace(/\s+/g, "");
      if (normalize(user.phoneNumber) !== normalize(parsedPhone)) {
        return NextResponse.json({ error: "Phone number does not match our records." }, { status: 401 });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashPassword(password) },
      });
    }

    const token = generateToken({
      userId: user.id,
      idPassportNumber: user.idPassportNumber,
      role: user.role,
      name: user.name,
    });

    const response = NextResponse.json({
      user: { id: user.id, name: user.name, country: user.country, address: user.address, idPassportNumber: user.idPassportNumber, phone: user.phoneNumber, role: user.role, personalInfo: user.personalInfo },
    });

    response.cookies.set("dhamma_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

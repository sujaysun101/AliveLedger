import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  findUserByEmail,
  getDemoUser,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  let body: { email?: string; password?: string; demo?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (body.demo) {
    const demoUser = getDemoUser();
    const token = createSessionToken(demoUser);
    const res = NextResponse.json({ user: demoUser });
    res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
    return res;
  }

  const email = body.email?.trim().toLowerCase() || "";
  const password = body.password || "";

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  const stored = findUserByEmail(email);
  if (!stored || !verifyPassword(password, stored.passwordHash)) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const user = {
    uid: stored.uid,
    email: stored.email,
    name: stored.name,
    company: stored.company,
    stage: stored.stage,
    role: stored.role,
  };

  const token = createSessionToken(user);
  const res = NextResponse.json({ user });
  res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
  return res;
}

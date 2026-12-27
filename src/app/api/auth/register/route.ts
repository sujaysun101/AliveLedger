import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  createUser,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  let body: {
    name?: string;
    email?: string;
    password?: string;
    company?: string;
    stage?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const name = body.name?.trim() || "";
  const email = body.email?.trim() || "";
  const password = body.password || "";

  if (name.length < 2) {
    return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please enter a valid work email." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  const created = createUser({
    name,
    email,
    password,
    company: body.company,
    stage: body.stage,
  });

  if (!created.ok) {
    return NextResponse.json({ error: created.error }, { status: 409 });
  }

  const token = createSessionToken(created.user);
  const res = NextResponse.json({ user: created.user }, { status: 201 });
  res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
  return res;
}

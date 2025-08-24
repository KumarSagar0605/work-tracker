import { NextResponse } from "next/server";

export async function POST(request) {
  const { access_token, refresh_token } = await request.json();
  const response = NextResponse.json({ success: true });

  // LOGOUT: delete cookies
  if (!access_token && !refresh_token) {
    response.cookies.set("sb-access-token", "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    response.cookies.set("sb-refresh-token", "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  }

  // LOGIN: set cookies for 24 hours
  response.cookies.set("sb-access-token", access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24, // 24 hours
  });
  response.cookies.set("sb-refresh-token", refresh_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return response;
}
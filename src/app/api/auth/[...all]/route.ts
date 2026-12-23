import { auth } from "@/lib/auth";

export async function GET(request: Request) {
  return auth.handler(request);
}

export async function POST(request: Request) {
  const pathname = new URL(request.url).pathname;
  if (pathname === "/api/auth/sign-up/email") {
    return Response.json(
      { message: "Public registration is disabled" },
      { status: 403 },
    );
  }

  return auth.handler(request);
}

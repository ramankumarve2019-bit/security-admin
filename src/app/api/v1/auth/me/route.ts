import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getUserPermissions } from "@/lib/rbac";

export async function GET() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Authentication required" } },
      { status: 401 },
    );
  }

  const permissions = await getUserPermissions(session.user.id);

  return Response.json({
    data: {
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      },
      permissions: [...permissions],
    },
  });
}

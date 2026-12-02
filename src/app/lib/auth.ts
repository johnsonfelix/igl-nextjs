import { cookies } from "next/headers";
import { verify } from "jsonwebtoken";
import prisma from "@/app/lib/prisma";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  companyId: string | null;
}

/**
 * Resolves the currently authenticated user from either the web session cookie (`userId`)
 * or a mobile `Authorization: Bearer <token>` header. Returns null if unauthenticated.
 */
export async function getAuthenticatedUser(req?: Request): Promise<AuthenticatedUser | null> {
  try {
    let userId: string | null = null;
    let tokenCompanyId: string | null = null;

    if (req) {
      const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.slice(7).trim();
        const secret = process.env.JWT_SECRET || "fallback_secret_do_not_use_in_production";
        try {
          const decoded = verify(token, secret) as { userId?: string; companyId?: string | null };
          if (decoded?.userId) {
            userId = decoded.userId;
            tokenCompanyId = decoded.companyId ?? null;
          }
        } catch {
          // Invalid or expired bearer token
        }
      }
    }

    if (!userId) {
      const cookieStore = await cookies();
      userId = cookieStore.get("userId")?.value ?? null;
    }

    if (!userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true },
    });

    if (!user) return null;

    let companyId = tokenCompanyId;
    if (!companyId) {
      const company = await prisma.company.findFirst({
        where: { userId: user.id },
        select: { id: true },
      });
      if (company) {
        companyId = company.id;
      } else {
        const branch = await prisma.branch.findFirst({
          where: { userId: user.id },
          select: { companyId: true },
        });
        companyId = branch?.companyId ?? null;
      }
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      companyId,
    };
  } catch {
    return null;
  }
}

import prisma from "@/app/lib/prisma";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  try {
    
    const cookieStore = await cookies();
    const userId = cookieStore.get('userId')?.value;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    
    const { companyId, name, website, established, size, about, address } = await req.json();

    if (!companyId) {
      return NextResponse.json({ error: "Company ID is required." }, { status: 400 });
    }
    
    if (!name) {
        return NextResponse.json({ error: "User name is required." }, { status: 400 });
    }

    
    const company = await prisma.company.findFirst({
      where: {
        id: companyId,
        userId: userId, 
      },
    });

    if (!company) {
      return NextResponse.json({ error: "Forbidden. You do not own this company profile." }, { status: 403 });
    }

    
    let establishedDate: Date | null = null;
    if (established) {
      const str = String(established).trim();
      if (/^\d{4}$/.test(str)) {
        establishedDate = new Date(`${str}-01-01T00:00:00.000Z`);
      } else {
        const d = new Date(str.replace(/\//g, '-'));
        if (!isNaN(d.getTime())) {
          establishedDate = d;
        }
      }
    }

    const existingLoc = await prisma.location.findFirst({ where: { companyId: company.id } });

    const [updatedCompany, updatedUser] = await prisma.$transaction([
      
      prisma.company.update({
        where: { id: company.id },
        data: {
          website: website || null,
          established: establishedDate,
          size: size || null,
          about: about || null,
          location: existingLoc
            ? { update: { address: address || "" } }
            : { create: { address: address || "", city: "", country: "" } },
        },
      }),
      // 2. Update the User model with the new name and completion status
      prisma.user.update({
        where: { id: userId },
        data: {
          name: name, // Save the user's name
          isCompleted: true,
        },
      }),
    ]);

    return NextResponse.json({ success: true, company: updatedCompany, user: updatedUser });

  } catch (error) {
    console.error("Profile completion error:", error);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}

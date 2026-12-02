import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { companyId, itemName, amount, status } = body;

    if (!companyId || !itemName || amount === undefined || isNaN(Number(amount))) {
      return NextResponse.json(
        { error: "companyId, itemName, and a valid amount are required." },
        { status: 400 }
      );
    }

    const totalAmount = Number(amount);
    const orderStatus = status === "COMPLETED" ? "COMPLETED" : "PENDING";

    const created = await prisma.purchaseOrder.create({
      data: {
        companyId,
        totalAmount,
        status: orderStatus,
        offlinePayment: true,
        items: {
          create: [
            {
              productId: "custom-admin-order",
              productType: "MEMBERSHIP",
              name: String(itemName).trim(),
              price: totalAmount,
              quantity: 1,
            },
          ],
        },
      },
      include: {
        company: {
          select: {
            name: true,
            logoUrl: true,
            memberId: true,
            designation: true,
            location: {
              select: {
                email: true,
                address: true,
                city: true,
                country: true,
              },
            },
          },
        },
        event: { select: { name: true } },
        items: true,
      },
    });

    return NextResponse.json(
      {
        ...created,
        company: {
          ...created.company,
          email: created.company.location?.email || "",
          address: created.company.location?.address || "",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/orders error:", error);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}

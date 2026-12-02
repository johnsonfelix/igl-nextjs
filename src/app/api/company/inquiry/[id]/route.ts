import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/app/lib/prisma'

export async function GET(
  req: NextRequest,
  
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    
    const resolvedParams = await params;

    const inquiry = await prisma.inquiry.findUnique({
      
      where: { id: resolvedParams.id },
      include: {
        company: true,
        responses: {
          include: { responder: true }
        }
      }
    });

    if (!inquiry) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }
    return NextResponse.json(inquiry);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await req.json();

    const existing = await prisma.inquiry.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }

    let cargoReadyTime: Date | null = existing.cargoReadyTime;
    if (data.cargoReadyTime) {
      const parsed = new Date(data.cargoReadyTime);
      if (!isNaN(parsed.getTime())) {
        cargoReadyTime = parsed;
      }
    }

    const updated = await prisma.inquiry.update({
      where: { id },
      data: {
        from: data.from ?? existing.from,
        to: data.to ?? existing.to,
        commodity: data.commodity ?? existing.commodity,
        cargoType: data.cargoType ?? existing.cargoType,
        weight: data.weight !== undefined && data.weight !== null ? Number(data.weight) : existing.weight,
        volume: data.volume !== undefined && data.volume !== null ? Number(data.volume) : existing.volume,
        cargoReadyTime: cargoReadyTime,
        incoterms: data.incoterms ?? existing.incoterms,
        freightTerm: data.freightTerm ?? existing.freightTerm,
        remark: data.remark ?? existing.remark,
        shipmentMode: data.shipmentMode ?? existing.shipmentMode,
      },
    });

    return NextResponse.json(updated);
  } catch (e) {
    console.error('Error updating inquiry:', e);
    return NextResponse.json({ error: 'Failed to update inquiry' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.inquiryResponse.deleteMany({ where: { inquiryId: id } });
    await prisma.inquiry.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'Inquiry deleted successfully' });
  } catch (e) {
    console.error('Error deleting inquiry:', e);
    return NextResponse.json({ error: 'Failed to delete inquiry' }, { status: 500 });
  }
}

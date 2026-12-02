import { NextResponse } from 'next/server';
import prisma from '@/app/lib/prisma';
import { getAuthenticatedUser } from '@/app/lib/auth';

export async function POST(request: Request) {
    try {
        const authUser = await getAuthenticatedUser(request);
        if (!authUser) {
            return NextResponse.json(
                { error: 'Authentication required. Please log in to submit a report.' },
                { status: 401 }
            );
        }

        const body = await request.json();
        const { companyId, reason } = body;

        if (!companyId || !reason) {
            return NextResponse.json(
                { error: 'Company ID and Reason are required' },
                { status: 400 }
            );
        }

        const report = await prisma.report.create({
            data: {
                reportedCompanyId: companyId,
                reason,
                status: 'PENDING',
            },
        });

        return NextResponse.json(report, { status: 201 });
    } catch (error) {
        console.error('Error submitting report:', error);
        return NextResponse.json(
            { error: 'Failed to submit report', details: String(error) },
            { status: 500 }
        );
    }
}

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const fromParam = searchParams.get('from');
        const toParam = searchParams.get('to');
        const days = parseInt(searchParams.get('days') || '30', 10);

        let since = new Date();
        let until = new Date();
        if (fromParam) {
            const parsedFrom = new Date(fromParam);
            if (!isNaN(parsedFrom.getTime())) since = parsedFrom;
        } else {
            since.setDate(since.getDate() - days);
        }
        if (toParam) {
            const parsedTo = new Date(toParam);
            if (!isNaN(parsedTo.getTime())) {
                parsedTo.setHours(23, 59, 59, 999);
                until = parsedTo;
            }
        }

        const dateRangeFilter = { gte: since, lte: until };

        
        const [
            totalVisits,
            uniqueVisitors,
            avgDurationResult,
            topPages,
            topCountries,
            deviceBreakdown,
            browserBreakdown,
            osBreakdown,
            recentVisits,
            visitsOverTime,
        ] = await Promise.all([
            
            prisma.siteVisit.count({ where: { createdAt: dateRangeFilter } }),

            
            prisma.siteVisit.groupBy({
                by: ['sessionId'],
                where: { createdAt: dateRangeFilter },
            }).then((r: any[]) => r.length),

            
            prisma.siteVisit.aggregate({
                _avg: { duration: true },
                where: { createdAt: dateRangeFilter, duration: { gt: 0 } },
            }),

            
            prisma.$queryRawUnsafe<{ page: string; count: bigint }[]>(
                `SELECT page, COUNT(*)::bigint as count FROM "SiteVisit" WHERE "createdAt" >= $1 AND "createdAt" <= $2 GROUP BY page ORDER BY count DESC LIMIT 10`,
                since,
                until
            ),

            
            prisma.$queryRawUnsafe<{ country: string; count: bigint }[]>(
                `SELECT COALESCE(country, 'Unknown') as country, COUNT(*)::bigint as count FROM "SiteVisit" WHERE "createdAt" >= $1 AND "createdAt" <= $2 AND country IS NOT NULL GROUP BY country ORDER BY count DESC LIMIT 10`,
                since,
                until
            ),

            
            prisma.$queryRawUnsafe<{ device: string; count: bigint }[]>(
                `SELECT COALESCE(device, 'Unknown') as device, COUNT(*)::bigint as count FROM "SiteVisit" WHERE "createdAt" >= $1 AND "createdAt" <= $2 GROUP BY device ORDER BY count DESC`,
                since,
                until
            ),

            
            prisma.$queryRawUnsafe<{ browser: string; count: bigint }[]>(
                `SELECT COALESCE(browser, 'Unknown') as browser, COUNT(*)::bigint as count FROM "SiteVisit" WHERE "createdAt" >= $1 AND "createdAt" <= $2 GROUP BY browser ORDER BY count DESC LIMIT 8`,
                since,
                until
            ),

            
            prisma.$queryRawUnsafe<{ os: string; count: bigint }[]>(
                `SELECT COALESCE(os, 'Unknown') as os, COUNT(*)::bigint as count FROM "SiteVisit" WHERE "createdAt" >= $1 AND "createdAt" <= $2 GROUP BY os ORDER BY count DESC LIMIT 8`,
                since,
                until
            ),

            
            prisma.siteVisit.findMany({
                where: { createdAt: dateRangeFilter },
                orderBy: { createdAt: 'desc' },
                take: 50,
                select: {
                    id: true,
                    page: true,
                    ip: true,
                    country: true,
                    city: true,
                    device: true,
                    browser: true,
                    os: true,
                    duration: true,
                    referrer: true,
                    createdAt: true,
                },
            }),

            
            prisma.$queryRawUnsafe<{ date: string; count: bigint }[]>(
                `SELECT TO_CHAR("createdAt", 'YYYY-MM-DD') as date, COUNT(*)::bigint as count FROM "SiteVisit" WHERE "createdAt" >= $1 GROUP BY date ORDER BY date ASC`,
                since
            ),
        ]);

        
        const sessionPageCounts = await prisma.$queryRawUnsafe<{ sessionid: string; pages: bigint }[]>(
            `SELECT "sessionId" as sessionid, COUNT(DISTINCT page)::bigint as pages FROM "SiteVisit" WHERE "createdAt" >= $1 GROUP BY "sessionId"`,
            since
        );
        const totalSessions = sessionPageCounts.length;
        const bounceSessions = sessionPageCounts.filter(s => Number(s.pages) === 1).length;
        const bounceRate = totalSessions > 0 ? Math.round((bounceSessions / totalSessions) * 100) : 0;

        
        const serialize = (arr: { count: bigint;[key: string]: any }[]) =>
            arr.map(item => ({ ...item, count: Number(item.count) }));

        return NextResponse.json({
            totalVisits,
            uniqueVisitors,
            avgDuration: Math.round(avgDurationResult._avg.duration || 0),
            bounceRate,
            topPages: serialize(topPages),
            topCountries: serialize(topCountries),
            deviceBreakdown: serialize(deviceBreakdown),
            browserBreakdown: serialize(browserBreakdown),
            osBreakdown: serialize(osBreakdown),
            recentVisits: recentVisits.map((v: any) => ({
                ...v,
                createdAt: v.createdAt.toISOString(),
            })),
            visitsOverTime: visitsOverTime.map((v: any) => ({
                date: v.date,
                count: Number(v.count),
            })),
        });
    } catch (error: any) {
        console.error('Analytics stats error:', error.message);
        return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
    }
}

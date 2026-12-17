import { NextResponse } from 'next/server';
import { fetchTrendingTopics } from '@/lib/services/trending';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/utils/logger';

export async function GET() {
  try {
    const trendingTopics = await fetchTrendingTopics();

    // Save topics to database
    const savedTopics = await Promise.all(
      trendingTopics.map(async (topic) => {
        return await prisma.topic.create({
          data: {
            title: topic.title,
            description: topic.description,
            popularity: topic.popularity,
            popularitySource: topic.source,
          },
        });
      })
    );

    return NextResponse.json({
      success: true,
      data: savedTopics
    });
  } catch (error) {
    logger.error('Error fetching topics', { error });
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch trending topics'
      },
      { status: 500 }
    );
  }
}

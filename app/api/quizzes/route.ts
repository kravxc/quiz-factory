import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/utils/logger';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const topicId = searchParams.get('topicId');

    const quizzes = await prisma.quiz.findMany({
      where: topicId ? { topicId } : undefined,
      include: {
        topic: {
          select: {
            id: true,
            title: true,
          }
        },
        questions: {
          include: {
            answers: true,
            source: {
              select: {
                url: true,
                title: true,
              }
            }
          },
          orderBy: {
            order: 'asc'
          }
        },
        attempts: {
          select: {
            id: true,
            score: true,
            totalQuestions: true,
            completedAt: true,
          },
          orderBy: {
            completedAt: 'desc'
          },
          take: 1
        },
        _count: {
          select: {
            questions: true,
            attempts: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json({
      success: true,
      data: quizzes
    });
  } catch (error) {
    logger.error('Error fetching quizzes', { error });
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch quizzes'
      },
      { status: 500 }
    );
  }
}

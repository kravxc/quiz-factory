import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/utils/logger';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json();
    const { id } = await params;

    const updatedQuiz = await prisma.quiz.update({
      where: { id },
      data: {
        title: body.title,
        description: body.description,
        status: body.status,
      },
      include: {
        topic: true,
        questions: {
          include: {
            answers: true
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: updatedQuiz
    });
  } catch (error) {
    logger.error('Error updating quiz', { error });
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to update quiz'
      },
      { status: 500 }
    );
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        topic: true,
        questions: {
          include: {
            answers: true,
            source: {
              select: {
                url: true,
                title: true
              }
            }
          },
          orderBy: {
            order: 'asc'
          }
        }
      }
    });

    if (!quiz) {
      return NextResponse.json(
        { success: false, error: 'Quiz not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: quiz
    });
  } catch (error) {
    logger.error('Error fetching quiz', { error });
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch quiz'
      },
      { status: 500 }
    );
  }
}

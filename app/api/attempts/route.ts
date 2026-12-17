import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { attemptCreateSchema, type UserAnswer } from '@/lib/validation/schemas';
import { ZodError } from 'zod';
import { logger } from '@/lib/utils/logger';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate input
    const validatedData = attemptCreateSchema.parse(body);
    const { quizId, score, totalQuestions, userAnswers } = validatedData;

    // Создаём попытку прохождения
    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId,
        score,
        totalQuestions,
        completedAt: new Date(),
        userAnswers: {
          create: userAnswers.map((answer: UserAnswer) => ({
            questionId: answer.questionId,
            answerId: answer.answerId,
            isCorrect: answer.isCorrect,
            timeSpent: answer.timeSpent,
          }))
        }
      },
      include: {
        userAnswers: true
      }
    });

    // Адаптация сложности на основе результатов
    await adaptDifficulty(quizId, score, totalQuestions);

    return NextResponse.json({
      success: true,
      data: attempt
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid input data',
          details: error.issues
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to save attempt'
      },
      { status: 500 }
    );
  }
}

async function adaptDifficulty(quizId: string, score: number, totalQuestions: number) {
  try {
    // Получаем параметры адаптации
    let params = await prisma.adaptationParams.findFirst();

    if (!params) {
      // Создаём дефолтные параметры, если их нет
      params = await prisma.adaptationParams.create({
        data: {
          difficultyWeight: 1.0,
          successRateTarget: 0.7,
          minDifficulty: 1,
          maxDifficulty: 5,
        }
      });
    }

    // Защита от деления на ноль
    if (totalQuestions === 0) {
      return;
    }

    const successRate = score / totalQuestions;

    // Корректировка сложности вопросов квиза
    if (successRate > params.successRateTarget) {
      // Слишком легко - увеличиваем сложность
      await prisma.question.updateMany({
        where: {
          quizId,
          difficulty: { lt: params.maxDifficulty }
        },
        data: {
          difficulty: {
            increment: Math.round(params.difficultyWeight)
          }
        }
      });
    } else if (successRate < params.successRateTarget - 0.2) {
      // Слишком сложно - уменьшаем сложность
      await prisma.question.updateMany({
        where: {
          quizId,
          difficulty: { gt: params.minDifficulty }
        },
        data: {
          difficulty: {
            decrement: Math.round(params.difficultyWeight)
          }
        }
      });
    }
  } catch (error) {
    logger.error('Error adapting difficulty', { quizId, error });
  }
}

export async function GET() {
  try {
    const attempts = await prisma.quizAttempt.findMany({
      include: {
        quiz: {
          select: {
            title: true,
            mechanic: true
          }
        },
        userAnswers: true
      },
      orderBy: {
        startedAt: 'desc'
      },
      take: 50
    });

    return NextResponse.json({
      success: true,
      data: attempts
    });
  } catch (error) {
    logger.error('Error fetching attempts', { error });
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch attempts'
      },
      { status: 500 }
    );
  }
}

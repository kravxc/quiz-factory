import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateQuizzes } from '@/lib/services/quiz-generator';
import { logger } from '@/lib/utils/logger';
import { searchUnsplashPhotos, downloadUnsplashPhoto } from '@/lib/services/unsplash';

async function addImagesToImageGuessQuiz(quizId: string) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      questions: {
        include: { answers: true },
        orderBy: { order: 'asc' }
      }
    }
  });

  if (!quiz || quiz.mechanic !== 'image_guess') return;

  logger.info(`Adding images to quiz: ${quiz.title} (${quiz.questions.length} questions)`);

  let totalImagesAdded = 0;
  let totalImagesFailed = 0;

  for (const question of quiz.questions) {
    // For image_guess, add image to the QUESTION itself, not answers
    if (question.imageUrl) {
      logger.info(`Image already exists for question: ${question.text}`);
      continue;
    }

    // Find the correct answer to use as search query
    const correctAnswer = question.answers.find(a => a.isCorrect);
    const searchQuery = correctAnswer?.text || question.text;

    try {
      logger.info(`Searching image for question using: "${searchQuery}"`);
      const photos = await searchUnsplashPhotos(searchQuery, 1);

      if (photos.length === 0) {
        logger.warn(`No image found for: "${searchQuery}"`);
        totalImagesFailed++;
        continue;
      }

      const filename = `quiz_${quiz.id.substring(0, 8)}_q${question.order + 1}.jpg`;
      const imageUrl = await downloadUnsplashPhoto(photos[0].urls.small, filename);

      await prisma.question.update({
        where: { id: question.id },
        data: { imageUrl }
      });

      logger.info(`✓ Image added for question "${question.text}": ${imageUrl}`);
      totalImagesAdded++;

      // Rate limiting: 1 request per second
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      logger.error(`Failed to add image for question: ${question.text}`, { error });
      totalImagesFailed++;
    }
  }

  logger.info(`Image summary for quiz ${quiz.id}: ${totalImagesAdded} added, ${totalImagesFailed} failed`);
  return { added: totalImagesAdded, failed: totalImagesFailed };
}

export async function POST(request: Request) {
  try {
    const { topicId } = await request.json();

    if (!topicId) {
      return NextResponse.json(
        { success: false, error: 'Topic ID is required' },
        { status: 400 }
      );
    }

    // Fetch topic and sources
    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      select: { id: true, title: true, description: true }
    });

    if (!topic) {
      return NextResponse.json(
        { success: false, error: 'Topic not found' },
        { status: 404 }
      );
    }

    const sources = await prisma.source.findMany({
      where: { topicId },
      select: { title: true, content: true, url: true }
    });

    // Generate quizzes using AI
    const generatedQuizzes = await generateQuizzes({
      topic: topic.title,
      description: topic.description || '',
      sources: sources,
    });

    // Save quizzes to database
    const savedQuizzes = await Promise.all(
      generatedQuizzes.map(async (quiz) => {
        const savedQuiz = await prisma.quiz.create({
          data: {
            topicId: topic.id,
            title: quiz.title,
            description: quiz.description,
            mechanic: quiz.mechanic,
            status: 'draft',
            questions: {
              create: quiz.questions.map((question, qIndex) => ({
                text: question.text,
                imageUrl: question.imageUrl || null,
                difficulty: 1,
                order: qIndex,
                answers: {
                  create: question.answers.map((answer, aIndex) => ({
                    text: answer.text,
                    isCorrect: answer.isCorrect,
                    order: aIndex,
                  }))
                }
              }))
            }
          },
          include: {
            questions: {
              include: {
                answers: true
              }
            }
          }
        });

        return savedQuiz;
      })
    );

    // Automatically add images to image_guess quizzes
    for (const quiz of savedQuizzes) {
      if (quiz.mechanic === 'image_guess') {
        logger.info(`Auto-adding images to image_guess quiz: ${quiz.title}`);

        try {
          await addImagesToImageGuessQuiz(quiz.id);
        } catch (error) {
          logger.error(`Failed to auto-add images to quiz ${quiz.id}`, { error });
          // Don't fail the whole request if image addition fails
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: savedQuizzes,
    });
  } catch (error) {
    logger.error('Quiz generation error', { error });
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate quizzes'
      },
      { status: 500 }
    );
  }
}

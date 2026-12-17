import { PrismaClient } from '@prisma/client';
import { searchUnsplashPhotos, downloadUnsplashPhoto } from '../lib/services/unsplash';
import { logger } from '../lib/utils/logger';

const prisma = new PrismaClient();

/**
 * Initialization script that ensures all image_guess quizzes have images
 * Run this on app startup or manually: npx tsx scripts/init-image-guess.ts
 */
async function initImageGuessQuizzes() {
  logger.info('🚀 Starting image_guess quizzes initialization...');

  try {
    // Find all image_guess quizzes
    const quizzes = await prisma.quiz.findMany({
      where: { mechanic: 'image_guess' },
      include: {
        questions: {
          include: { answers: true },
          orderBy: { order: 'asc' }
        }
      }
    });

    logger.info(`Found ${quizzes.length} image_guess quizzes`);

    let totalFixed = 0;

    for (const quiz of quizzes) {
      // Check if quiz needs fixing
      const answersWithoutImages = quiz.questions.flatMap(q =>
        q.answers.filter(a => !a.imageUrl)
      );

      if (answersWithoutImages.length === 0) {
        logger.info(`✅ Quiz "${quiz.title}" already has all images`);
        continue;
      }

      logger.info(`🔧 Fixing quiz "${quiz.title}" (${answersWithoutImages.length} images missing)`);

      // Add images to answers
      for (const question of quiz.questions) {
        for (const answer of question.answers) {
          if (answer.imageUrl) continue;

          try {
            const photos = await searchUnsplashPhotos(answer.text, 1);

            if (photos.length === 0) {
              logger.warn(`⚠️  No image found for: "${answer.text}"`);
              continue;
            }

            const filename = `q_${quiz.id.substring(0, 8)}_qst${question.order + 1}_ans${answer.order + 1}.jpg`;
            const imageUrl = await downloadUnsplashPhoto(photos[0].urls.regular, filename);

            await prisma.answer.update({
              where: { id: answer.id },
              data: { imageUrl }
            });

            totalFixed++;
            logger.info(`✅ Added: ${imageUrl}`);

            // Rate limiting
            await new Promise(resolve => setTimeout(resolve, 1000));
          } catch (error) {
            logger.error(`❌ Failed to add image for "${answer.text}"`, { error });
          }
        }
      }
    }

    logger.info(`✨ Initialization complete! Fixed ${totalFixed} images across ${quizzes.length} quizzes`);
  } catch (error) {
    logger.error('Initialization failed', { error });
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run if executed directly
if (require.main === module) {
  initImageGuessQuizzes()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

export { initImageGuessQuizzes };

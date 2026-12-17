import { searchUnsplashPhotos, downloadUnsplashPhoto } from './unsplash';
import { logger } from '@/lib/utils/logger';

interface Answer {
  id: string;
  text: string;
  imageUrl: string | null;
  order: number;
}

interface Question {
  id: string;
  text: string;
  order: number;
  answers: Answer[];
}

interface Quiz {
  id: string;
  title: string;
  mechanic: string;
  questions: Question[];
}

/**
 * Automatically adds images to all answers in image_guess quizzes
 */
export async function addImagesToQuiz(quiz: Quiz): Promise<void> {
  if (quiz.mechanic !== 'image_guess') {
    return;
  }

  logger.info(`Adding images to image_guess quiz: ${quiz.title}`);

  for (const question of quiz.questions) {
    for (const answer of question.answers) {
      if (answer.imageUrl) {
        continue; // Skip if already has image
      }

      try {
        const searchQuery = answer.text;
        logger.info(`Searching image for: "${searchQuery}"`);

        const photos = await searchUnsplashPhotos(searchQuery, 1);

        if (photos.length === 0) {
          logger.warn(`No image found for: "${searchQuery}"`);
          continue;
        }

        const photo = photos[0];
        const filename = `q_${quiz.id.substring(0, 8)}_qst${question.order + 1}_ans${answer.order + 1}.jpg`;

        const imageUrl = await downloadUnsplashPhoto(
          photo.urls.regular,
          filename
        );

        // Update answer with image URL
        answer.imageUrl = imageUrl;

        logger.info(`Image added: ${imageUrl}`);

        // Rate limiting: wait 1 second between requests
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        logger.error(`Failed to add image for answer: ${answer.text}`, { error });
      }
    }
  }

  logger.info(`Completed adding images to quiz: ${quiz.title}`);
}

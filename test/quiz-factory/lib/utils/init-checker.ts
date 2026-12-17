import { initImageGuessQuizzes } from '../../scripts/init-image-guess';
import { logger } from '../utils/logger';

let isInitialized = false;
let initPromise: Promise<void> | null = null;

/**
 * Initialize image_guess quizzes on first request
 * Runs in background, doesn't block requests
 */
export async function ensureImageGuessInitialized(): Promise<void> {
  if (isInitialized) {
    return;
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      logger.info('Running image_guess initialization in background...');
      await initImageGuessQuizzes();
      isInitialized = true;
      logger.info('Image_guess initialization completed');
    } catch (error) {
      logger.error('Image_guess initialization failed', { error });
      // Don't set isInitialized = true, so it can retry on next request
      initPromise = null;
    }
  })();

  return initPromise;
}

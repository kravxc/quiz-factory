import { logger } from '@/lib/utils/logger';

interface UnsplashPhoto {
  id: string;
  urls: {
    regular: string;
    small: string;
    thumb: string;
  };
  alt_description: string | null;
  user: {
    name: string;
    username: string;
  };
}

const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY || '';
const RATE_LIMIT_DELAY = 1000; // 1 second between requests

export async function searchUnsplashPhotos(
  query: string,
  count: number = 1
): Promise<UnsplashPhoto[]> {
  if (!UNSPLASH_ACCESS_KEY) {
    logger.warn('UNSPLASH_ACCESS_KEY not configured, skipping image search');
    return [];
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 seconds timeout

    const response = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${count}&orientation=landscape`,
      {
        headers: {
          Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`,
          'Accept-Version': 'v1',
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 403) {
        logger.warn('Unsplash API rate limit exceeded');
        return [];
      }
      throw new Error(`Unsplash API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    logger.info(`Found ${data.results?.length || 0} images for query: "${query}"`);
    return data.results || [];
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      logger.warn(`Unsplash search timeout for query: "${query}"`);
    } else {
      logger.error('Failed to fetch Unsplash photos', { query, error });
    }
    return [];
  }
}

export async function downloadUnsplashPhoto(
  photoUrl: string,
  filename: string,
  outputDir?: string
): Promise<string> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 seconds timeout

    const response = await fetch(photoUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const fs = await import('fs/promises');
    const path = await import('path');

    // Use public/images directory
    const resolvedOutputDir = outputDir || path.join(process.cwd(), 'public', 'images');

    // Create directory if it doesn't exist
    try {
      await fs.mkdir(resolvedOutputDir, { recursive: true });
    } catch (err) {
      // Directory already exists, ignore
    }

    const filepath = path.join(resolvedOutputDir, filename);
    await fs.writeFile(filepath, buffer);

    logger.info(`Downloaded image: ${filename} (${(buffer.length / 1024).toFixed(2)} KB)`);
    return `/images/${filename}`;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      logger.warn(`Image download timeout: ${filename}`);
    } else {
      logger.error(`Failed to download image: ${filename}`, { error });
    }
    throw error;
  }
}

export async function downloadImagesWithRetry(
  photos: UnsplashPhoto[],
  filenamePrefix: string,
  maxRetries: number = 2
): Promise<string[]> {
  const imageUrls: string[] = [];

  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i];
    const filename = `${filenamePrefix}_${i + 1}.jpg`;

    let attempts = 0;
    let success = false;
    let imageUrl = '';

    while (attempts < maxRetries && !success) {
      try {
        imageUrl = await downloadUnsplashPhoto(photo.urls.small, filename);
        success = true;
        imageUrls.push(imageUrl);

        // Rate limiting
        if (i < photos.length - 1) {
          await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY));
        }
      } catch (error) {
        attempts++;
        logger.warn(`Download attempt ${attempts}/${maxRetries} failed for ${filename}`);

        if (attempts < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 2000)); // Wait before retry
        }
      }
    }

    if (!success) {
      logger.error(`Failed to download image after ${maxRetries} attempts: ${filename}`);
    }
  }

  return imageUrls;
}

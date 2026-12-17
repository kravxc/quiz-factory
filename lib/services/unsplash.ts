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

export async function searchUnsplashPhotos(
  query: string,
  count: number = 1
): Promise<UnsplashPhoto[]> {
  if (!UNSPLASH_ACCESS_KEY) {
    throw new Error('UNSPLASH_ACCESS_KEY not configured');
  }

  try {
    const response = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${count}&orientation=landscape`,
      {
        headers: {
          Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Unsplash API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.results || [];
  } catch (error) {
    logger.error('Failed to fetch Unsplash photos', { query, error });
    throw error;
  }
}

export async function downloadUnsplashPhoto(
  photoUrl: string,
  filename: string,
  outputDir?: string
): Promise<string> {
  try {
    const response = await fetch(photoUrl);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const fs = await import('fs/promises');
    const path = await import('path');

    // Use relative path from project root
    const resolvedOutputDir = outputDir || path.join(process.cwd(), 'public');
    const filepath = path.join(resolvedOutputDir, filename);
    await fs.writeFile(filepath, buffer);

    logger.info(`Downloaded image: ${filename}`);
    return `/${filename}`;
  } catch (error) {
    logger.error(`Failed to download image: ${filename}`, { error });
    throw error;
  }
}

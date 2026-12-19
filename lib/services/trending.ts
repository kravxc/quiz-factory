interface TrendingTopic {
  title: string;
  description: string;
  popularity: number;
  source: string;
}

// Fallback topics if API fails
const FALLBACK_TOPICS: TrendingTopic[] = [
  {
    title: 'JavaScript Best Practices 2026',
    description: 'Modern JavaScript patterns and techniques',
    popularity: 100,
    source: 'Default',
  },
  {
    title: 'TypeScript Advanced Types',
    description: 'Deep dive into TypeScript type system',
    popularity: 95,
    source: 'Default',
  },
  {
    title: 'React Server Components',
    description: 'Understanding React Server Components',
    popularity: 90,
    source: 'Default',
  },
  {
    title: 'Node.js Performance Optimization',
    description: 'Optimizing Node.js applications',
    popularity: 85,
    source: 'Default',
  },
  {
    title: 'Web Security Fundamentals',
    description: 'Essential web security concepts',
    popularity: 80,
    source: 'Default',
  },
];

export async function fetchTrendingTopics(): Promise<TrendingTopic[]> {
  // Using HackerNews API as a free source
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // Reduced to 10 seconds

    const response = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json', {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Quiz-Factory/1.0',
      },
      next: { revalidate: 300 }, // Cache for 5 minutes
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const topStoryIds = (await response.json()).slice(0, 10);

    const stories = await Promise.all(
      topStoryIds.map(async (id: number) => {
        const storyController = new AbortController();
        const storyTimeoutId = setTimeout(() => storyController.abort(), 5000); // Reduced to 5 seconds per story

        try {
          const storyRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
            signal: storyController.signal,
            headers: {
              'User-Agent': 'Quiz-Factory/1.0',
            },
            next: { revalidate: 300 },
          });
          clearTimeout(storyTimeoutId);
          return storyRes.json();
        } catch (error) {
          clearTimeout(storyTimeoutId);
          console.error(`Failed to fetch story ${id}:`, error);
          return null;
        }
      })
    );

    const validStories = stories
      .filter((story) => story !== null)
      .map((story) => ({
        title: story.title,
        description: story.url || `HackerNews story #${story.id}`,
        popularity: story.score || 0,
        source: 'HackerNews',
      }));

    // If we got at least some stories, return them
    if (validStories.length > 0) {
      return validStories;
    }

    // Otherwise use fallback
    console.warn('No stories fetched from HackerNews, using fallback topics');
    return FALLBACK_TOPICS;
  } catch (error) {
    console.error('Failed to fetch trending topics:', error);
    // Return fallback topics instead of throwing
    console.warn('Using fallback topics due to API error');
    return FALLBACK_TOPICS;
  }
}

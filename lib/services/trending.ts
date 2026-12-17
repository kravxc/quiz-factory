interface TrendingTopic {
  title: string;
  description: string;
  popularity: number;
  source: string;
}

export async function fetchTrendingTopics(): Promise<TrendingTopic[]> {
  // Using HackerNews API as a free source
  try {
    const response = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json');
    const topStoryIds = (await response.json()).slice(0, 10);

    const stories = await Promise.all(
      topStoryIds.map(async (id: number) => {
        const storyRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
        return storyRes.json();
      })
    );

    return stories.map((story) => ({
      title: story.title,
      description: story.url || `HackerNews story #${story.id}`,
      popularity: story.score || 0,
      source: 'HackerNews',
    }));
  } catch (error) {
    console.error('Failed to fetch trending topics:', error);
    return [];
  }
}

import { z } from 'zod';

interface QuizGenerationInput {
  topic: string;
  description: string;
  sources: Array<{ title: string; content: string; url: string }>;
}

// Zod schemas for validation
const generatedAnswerSchema = z.object({
  text: z.string().min(1),
  isCorrect: z.boolean(),
});

const generatedQuestionSchema = z.object({
  text: z.string().min(1),
  answers: z.array(generatedAnswerSchema).min(2),
  imageUrl: z.string().url().optional(),
});

const generatedQuizSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  mechanic: z.enum(['multiple_choice', 'true_false', 'image_guess', 'fill_blank', 'ranking']),
  questions: z.array(generatedQuestionSchema).min(1),
});

const generatedQuizzesSchema = z.array(generatedQuizSchema);

interface GeneratedQuestion {
  text: string;
  answers: Array<{ text: string; isCorrect: boolean }>;
  imageUrl?: string;
}

interface GeneratedQuiz {
  title: string;
  description: string;
  mechanic: string;
  questions: GeneratedQuestion[];
}

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';

export async function generateQuizzes(
  input: QuizGenerationInput
): Promise<GeneratedQuiz[]> {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY not configured');
  }

  const prompt = `Create 5 different quiz formats about "${input.topic}".

Sources:
${input.sources.map((s, i) => `${i + 1}. ${s.title}: ${s.content.slice(0, 500)}`).join('\n')}

Generate 5 quizzes with different mechanics:
1. Multiple choice (4 answers, 1 correct)
2. True/False
3. Image-based multiple choice (DO NOT include imageUrl fields - images will be added manually later)
4. Fill in the blank
5. Ranking/Order

For each quiz, provide:
- title (short, catchy)
- description (1 sentence)
- mechanic (one of: multiple_choice, true_false, image_guess, fill_blank, ranking)
- questions (array of 5 questions, each with text, answers array with text and isCorrect)

IMPORTANT: Do NOT generate any imageUrl fields in the response. Return text-only answers.

Return ONLY valid JSON array of 5 quizzes, no markdown, no explanations.`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages: [
          {
            role: 'system',
            content: 'You are a quiz generator. Return only valid JSON arrays.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error('Empty response from Groq API');
    }

    // Parse JSON from response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('No JSON array found in response');
    }

    const rawQuizzes = JSON.parse(jsonMatch[0]);

    // Validate AI response structure
    const validatedQuizzes = generatedQuizzesSchema.parse(rawQuizzes);

    return validatedQuizzes;
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((e) => e.message).join(', ');
      throw new Error(`Invalid AI response format: ${errorMessages}`);
    }
    throw error;
  }
}

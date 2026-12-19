import { z } from 'zod';
import { jsonrepair } from 'jsonrepair';
import { logger } from '@/lib/utils/logger';

interface QuizGenerationInput {
  topic: string;
  description: string;
  sources: Array<{ title: string; content: string; url: string }>;
}

// Zod schemas for validation
const generatedAnswerSchema = z.object({
  text: z.string().min(1),
  isCorrect: z.boolean().default(false), // Default to false if missing
});

const generatedQuestionSchema = z.object({
  text: z.string().min(1),
  answers: z.array(generatedAnswerSchema).min(1), // Allow at least 1 answer (for fill_blank)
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

async function callGroqAPI(prompt: string, maxTokens: number = 4000): Promise<string> {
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
          content: 'You are a quiz generator. Return ONLY valid JSON arrays. No markdown, no code blocks, no explanations. Just pure JSON.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.3, // Lower temperature for more consistent formatting
      max_tokens: maxTokens,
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

  return content;
}

export async function generateQuizzes(
  input: QuizGenerationInput
): Promise<GeneratedQuiz[]> {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY not configured');
  }

  const prompt = `Create 5 different quiz formats about "${input.topic}".

Sources:
${input.sources.map((s, i) => `${i + 1}. ${s.title}: ${s.content.slice(0, 500)}`).join('\n')}

Generate 5 quizzes with different mechanics. IMPORTANT: Each quiz should have EXACTLY 3 questions (not 5).

CRITICAL RULES FOR ALL ANSWERS:
- EVERY answer object MUST have "isCorrect" field set to either true or false (boolean)
- NEVER omit the "isCorrect" field
- Each question MUST have at least ONE answer with "isCorrect": true

1. Multiple Choice Quiz:
   - mechanic: "multiple_choice"
   - Each question has 4 answers (1 correct, 3 incorrect)
   - Format: { "text": "question", "answers": [{ "text": "answer", "isCorrect": true }, { "text": "wrong", "isCorrect": false }, ...] }

2. True/False Quiz:
   - mechanic: "true_false"
   - Each question has exactly 2 answers: "True" and "False"
   - Format: { "text": "statement", "answers": [{ "text": "True", "isCorrect": true }, { "text": "False", "isCorrect": false }] }

3. Image-Based Quiz (text only):
   - mechanic: "image_guess"
   - Each question has 4 answers about visual concepts
   - DO NOT include imageUrl fields
   - MUST include "isCorrect": true for one answer, "isCorrect": false for others
   - Format: { "text": "What is shown?", "answers": [{ "text": "option", "isCorrect": true }, ...] }

4. Fill in the Blank Quiz:
   - mechanic: "fill_blank"
   - Each question has 4 possible answers to fill the blank (1 correct)
   - Use ___ or [blank] to indicate where to fill
   - MUST include "isCorrect": true for one answer, "isCorrect": false for others
   - Format: { "text": "The ___ is important", "answers": [{ "text": "word", "isCorrect": true }, ...] }

5. Ranking Quiz:
   - mechanic: "ranking"
   - Each question has 3-4 items to put in correct order
   - Mark ONLY the first item as "isCorrect": true, others "isCorrect": false
   - Format: { "text": "Order these by...", "answers": [{ "text": "item1", "isCorrect": true }, { "text": "item2", "isCorrect": false }, ...] }

For each quiz provide:
- title (short, catchy, avoid special quotes like " or ')
- description (1 sentence explaining the quiz, avoid special quotes)
- mechanic (one of the 5 types above)
- questions (array of EXACTLY 3 questions)

CRITICAL JSON RULES:
1. Return ONLY valid JSON array starting with [ and ending with ]
2. No markdown, no code blocks, no explanations, no comments
3. Use only standard double quotes " (not " or ')
4. Escape any internal quotes with \"
5. Every answer MUST have "isCorrect": true or "isCorrect": false
6. All brackets and braces must be balanced

Example format:
[
  {
    "title": "Quiz Title",
    "description": "Quiz description",
    "mechanic": "multiple_choice",
    "questions": [
      {
        "text": "Question text?",
        "answers": [
          { "text": "Answer 1", "isCorrect": true },
          { "text": "Answer 2", "isCorrect": false },
          { "text": "Answer 3", "isCorrect": false },
          { "text": "Answer 4", "isCorrect": false }
        ]
      }
    ]
  }
]`;

  try {
    // First attempt with standard tokens
    let content: string;
    try {
      content = await callGroqAPI(prompt, 4000);
    } catch (error) {
      console.error('First attempt failed, retrying with smaller token limit:', error);
      // Retry with smaller token limit for more reliable JSON
      content = await callGroqAPI(prompt, 3000);
    }

    // Parse JSON from response with better error handling
    let jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('No JSON array found in response');
    }

    let jsonString = jsonMatch[0];

    // Aggressive JSON cleanup
    jsonString = jsonString
      // Remove trailing commas before closing braces/brackets
      .replace(/,(\s*[}\]])/g, '$1')
      // Remove control characters except spaces
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
      // Normalize whitespace
      .replace(/\s+/g, ' ')
      // Fix common quote issues in strings
      .replace(/([{,]\s*\w+\s*):\s*([^"{\[,}\]]+?)(\s*[,}\]])/g, '$1: "$2"$3')
      // Remove newlines that break JSON strings
      .replace(/\n/g, ' ')
      .replace(/\r/g, '')
      .replace(/\t/g, ' ')
      // Fix double quotes inside strings (escape them)
      .replace(/"([^"]*)"([^":,}\]]*?)"/g, (match, p1, p2) => {
        if (p2.trim()) {
          return `"${p1}\\"${p2}"`;
        }
        return match;
      })
      .trim();

    let rawQuizzes;
    try {
      rawQuizzes = JSON.parse(jsonString);
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      console.error('Problematic JSON (first 1000 chars):', jsonString.slice(0, 1000));

      // Try to find the exact position of error
      if (parseError instanceof Error && parseError.message.includes('position')) {
        const posMatch = parseError.message.match(/position (\d+)/);
        if (posMatch) {
          const pos = parseInt(posMatch[1]);
          console.error(`JSON around error position ${pos}:`, jsonString.slice(Math.max(0, pos - 50), Math.min(jsonString.length, pos + 50)));
        }
      }

      // Last resort: try to fix common issues and parse again
      try {
        console.log('Attempting to repair JSON with jsonrepair...');
        const repairedJson = jsonrepair(jsonString);
        rawQuizzes = JSON.parse(repairedJson);
        console.log('✓ Successfully repaired and parsed JSON');
      } catch (repairError) {
        console.error('JSON repair failed:', repairError);

        // Final attempt: truncate and repair
        try {
          const lastBracket = jsonString.lastIndexOf(']');
          if (lastBracket !== -1) {
            const truncated = jsonString.slice(0, lastBracket + 1);
            const repairedTruncated = jsonrepair(truncated);
            rawQuizzes = JSON.parse(repairedTruncated);
            console.log('✓ Successfully recovered with truncation + repair');
          } else {
            throw new Error('No closing bracket found');
          }
        } catch (finalError) {
          throw new Error(`Failed to parse AI response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`);
        }
      }
    }

    // Validate AI response structure
    const validatedQuizzes = generatedQuizzesSchema.parse(rawQuizzes);

    // Post-validation: Ensure each question has at least one correct answer
    const fixedQuizzes = validatedQuizzes.map(quiz => ({
      ...quiz,
      questions: quiz.questions.map(question => {
        const hasCorrectAnswer = question.answers.some(a => a.isCorrect);

        if (!hasCorrectAnswer && question.answers.length > 0) {
          // Mark the first answer as correct if none are marked
          logger.warn(`No correct answer found in question "${question.text}", marking first as correct`);
          return {
            ...question,
            answers: question.answers.map((a, idx) => ({
              ...a,
              isCorrect: idx === 0
            }))
          };
        }

        return question;
      })
    }));

    return fixedQuizzes;
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((e) => e.message).join(', ');
      throw new Error(`Invalid AI response format: ${errorMessages}`);
    }
    throw error;
  }
}

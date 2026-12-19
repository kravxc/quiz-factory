'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Save, Trash2, Plus, ArrowLeft, Pencil, X } from 'lucide-react';
import Link from 'next/link';

interface Answer {
  id: string;
  text: string;
  isCorrect: boolean;
  imageUrl: string | null;
  order: number;
}

interface Question {
  id: string;
  text: string;
  imageUrl: string | null;
  difficulty: number;
  order: number;
  answers: Answer[];
}

interface Quiz {
  id: string;
  title: string;
  description: string | null;
  mechanic: string;
  status: string;
  questions: Question[];
}

function EditPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const quizId = searchParams.get('quizId');

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const [editingQuestionText, setEditingQuestionText] = useState('');
  const [editingAnswerText, setEditingAnswerText] = useState('');

  useEffect(() => {
    if (quizId) {
      fetchQuiz();
    }
  }, [quizId]);

  const fetchQuiz = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/quizzes/${quizId}`);
      const data = await response.json();
      if (data.success) {
        setQuiz(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  const startEditingQuestion = (questionId: string, currentText: string) => {
    setEditingQuestionId(questionId);
    setEditingQuestionText(currentText);
  };

  const saveQuestion = async (questionId: string) => {
    const newText = editingQuestionText.trim();
    if (!newText) return;

    // Optimistic update - update UI immediately
    setQuiz(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map(q =>
          q.id === questionId ? { ...q, text: newText } : q
        )
      };
    });
    setEditingQuestionId(null);
    setEditingQuestionText('');

    try {
      const response = await fetch(`/api/questions/${questionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: newText })
      });

      const data = await response.json();
      if (!data.success) {
        // Rollback on error
        await fetchQuiz();
        console.error('Failed to update question:', data.error);
      }
    } catch (error) {
      // Rollback on error
      await fetchQuiz();
      console.error('Failed to update question:', error);
    }
  };

  const cancelEditingQuestion = () => {
    setEditingQuestionId(null);
    setEditingQuestionText('');
  };

  const startEditingAnswer = (answerId: string, currentText: string) => {
    setEditingAnswerId(answerId);
    setEditingAnswerText(currentText);
  };

  const saveAnswer = async (answerId: string, isCorrect?: boolean) => {
    const newText = editingAnswerText.trim();
    if (!newText && isCorrect === undefined) return;

    // Optimistic update - update UI immediately
    setQuiz(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map(q => ({
          ...q,
          answers: q.answers.map(a =>
            a.id === answerId
              ? { ...a, text: newText || a.text, isCorrect: isCorrect ?? a.isCorrect }
              : a
          )
        }))
      };
    });
    setEditingAnswerId(null);
    setEditingAnswerText('');

    try {
      const payload: any = {};
      if (newText) payload.text = newText;
      if (isCorrect !== undefined) payload.isCorrect = isCorrect;

      const response = await fetch(`/api/answers/${answerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!data.success) {
        // Rollback on error
        await fetchQuiz();
        console.error('Failed to update answer:', data.error);
      }
    } catch (error) {
      // Rollback on error
      await fetchQuiz();
      console.error('Failed to update answer:', error);
    }
  };

  const cancelEditingAnswer = () => {
    setEditingAnswerId(null);
    setEditingAnswerText('');
  };

  const toggleCorrectAnswer = async (questionId: string, answerId: string) => {
    const question = quiz?.questions.find(q => q.id === questionId);
    if (!question) return;

    const answer = question.answers.find(a => a.id === answerId);
    if (!answer) return;

    const newIsCorrect = !answer.isCorrect;

    // Optimistic update - update UI immediately
    setQuiz(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map(q => ({
          ...q,
          answers: q.answers.map(a =>
            a.id === answerId ? { ...a, isCorrect: newIsCorrect } : a
          )
        }))
      };
    });

    try {
      const response = await fetch(`/api/answers/${answerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCorrect: newIsCorrect })
      });

      const data = await response.json();
      if (!data.success) {
        // Rollback on error
        await fetchQuiz();
        console.error('Failed to update answer:', data.error);
      }
    } catch (error) {
      // Rollback on error
      await fetchQuiz();
      console.error('Failed to update answer:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Загружаем квиз...</p>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Квиз не найден</p>
          <Link href="/" className="text-indigo-600 hover:text-indigo-800">
            Вернуться на главную
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </Link>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{quiz.title}</h1>
                <p className="text-sm text-gray-600">
                  {quiz.mechanic} • {quiz.questions.length} вопросов
                </p>
              </div>
            </div>
            <Link
              href={`/play?quizId=${quiz.id}`}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm font-medium"
            >
              Пройти квиз
            </Link>
          </div>
        </div>
      </div>

      {/* Questions */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="space-y-6">
          {quiz.questions.map((question, qIndex) => (
            <div key={question.id} className="bg-white rounded-xl shadow-sm p-6">
              {/* Question Header */}
              <div className="flex items-start gap-4 mb-4">
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-semibold flex-shrink-0">
                  {qIndex + 1}
                </div>
                <div className="flex-1">
                  {editingQuestionId === question.id ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editingQuestionText}
                        onChange={(e) => setEditingQuestionText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            saveQuestion(question.id);
                          }
                          if (e.key === 'Escape') {
                            cancelEditingQuestion();
                          }
                        }}
                        onBlur={() => saveQuestion(question.id)}
                        className="flex-1 px-3 py-2 border border-indigo-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                        autoFocus
                      />
                      <button
                        onClick={cancelEditingQuestion}
                        className="p-2 text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="text-lg font-medium text-gray-900">
                        {question.text}
                      </h3>
                      <button
                        onClick={() => startEditingQuestion(question.id, question.text)}
                        className="p-2 text-gray-400 hover:text-indigo-600 transition"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Question Image */}
              {question.imageUrl && (
                <div className="mb-4 ml-14">
                  <img
                    src={question.imageUrl}
                    alt="Question"
                    className="max-w-sm rounded-lg border border-gray-200"
                  />
                </div>
              )}

              {/* Answers */}
              <div className="ml-14 space-y-3">
                {question.answers
                  .sort((a, b) => a.order - b.order)
                  .map((answer, aIndex) => (
                    <div
                      key={answer.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border-2 transition ${
                        answer.isCorrect
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-200 bg-white'
                      }`}
                    >
                      <button
                        onClick={() => toggleCorrectAnswer(question.id, answer.id)}
                        className={`flex-shrink-0 w-6 h-6 rounded border-2 flex items-center justify-center transition ${
                          answer.isCorrect
                            ? 'border-green-500 bg-green-500'
                            : 'border-gray-300 hover:border-green-500'
                        }`}
                      >
                        {answer.isCorrect && (
                          <svg
                            className="w-4 h-4 text-white"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        )}
                      </button>

                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 text-gray-600 text-sm font-medium flex-shrink-0">
                        {String.fromCharCode(65 + aIndex)}
                      </div>

                      {editingAnswerId === answer.id ? (
                        <div className="flex-1 flex gap-2">
                          <input
                            type="text"
                            value={editingAnswerText}
                            onChange={(e) => setEditingAnswerText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                saveAnswer(answer.id);
                              }
                              if (e.key === 'Escape') {
                                cancelEditingAnswer();
                              }
                            }}
                            onBlur={() => saveAnswer(answer.id)}
                            className="flex-1 px-3 py-1 border border-indigo-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm text-gray-900"
                            autoFocus
                          />
                          <button
                            onClick={cancelEditingAnswer}
                            className="p-1 text-gray-400 hover:text-gray-600"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="flex-1 text-gray-900">{answer.text}</span>
                          <button
                            onClick={() => startEditingAnswer(answer.id, answer.text)}
                            className="p-1 text-gray-400 hover:text-indigo-600 transition"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  ))}
              </div>

              {/* Question Footer */}
              <div className="ml-14 mt-4 flex items-center justify-between text-sm text-gray-500">
                <span>Сложность: {question.difficulty}/5</span>
                <span className="text-xs text-gray-400">ID: {question.id.slice(0, 8)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Back to Home */}
        <div className="mt-8 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-indigo-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Вернуться к списку квизов
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function EditPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Загружаем квиз...</p>
        </div>
      </div>
    }>
      <EditPageContent />
    </Suspense>
  );
}

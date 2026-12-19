'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, RefreshCw, ChevronRight, Edit, Play, Star, RotateCcw, Trophy } from 'lucide-react';
import Link from 'next/link';

interface Topic {
  id: string;
  title: string;
  description: string;
  popularity: number;
  popularitySource: string;
}

interface Quiz {
  id: string;
  title: string;
  mechanic: string;
  status: string;
  _count: {
    questions: number;
    attempts: number;
  };
  attempts?: Array<{
    id: string;
    score: number;
    totalQuestions: number;
    completedAt: Date;
  }>;
}

export default function Home() {
  const router = useRouter();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTopics();
    loadQuizzes();
  }, []);

  const loadTopics = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/topics');
      const data = await response.json();
      if (data.success) {
        setTopics(data.data);
      } else {
        setError(data.error || 'Ошибка загрузки тем');
      }
    } catch (err) {
      setError('Ошибка сети. Проверьте подключение.');
    } finally {
      setLoading(false);
    }
  };

  const loadQuizzes = async () => {
    try {
      const response = await fetch('/api/quizzes');
      const data = await response.json();
      if (data.success) {
        setQuizzes(data.data);
      }
    } catch (err) {
      console.error('Failed to load quizzes:', err);
    }
  };

  const generateQuizzes = async (topicId: string) => {
    setGenerating(topicId);
    setError(null);
    try {
      const response = await fetch('/api/quizzes/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topicId }),
      });
      const data = await response.json();
      if (data.success) {
        await loadQuizzes();
        // Use Next.js router instead of window.location to avoid page reload
        router.push('/editor');
      } else {
        setError(data.error || 'Ошибка генерации квизов');
      }
    } catch (err) {
      setError('Ошибка генерации. Проверьте GROQ_API_KEY в .env');
    } finally {
      setGenerating(null);
    }
  };

  const getMechanicLabel = (mechanic: string) => {
    const labels: Record<string, string> = {
      'multiple_choice': 'Выбор ответа',
      'true_false': 'Правда/Ложь',
      'image_guess': 'По картинке',
      'fill_blank': 'Заполни пропуск',
      'ranking': 'Расположи'
    };
    return labels[mechanic] || mechanic;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4 flex items-center justify-center gap-3">
            <Sparkles className="w-12 h-12 text-indigo-600" />
            Фабрика Опросников
          </h1>
          <p className="text-xl text-gray-600">
            Превращаем популярные темы в увлекательные квизы с помощью AI
          </p>
        </header>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            <strong>Ошибка:</strong> {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Трендовые темы */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-gray-800">
                Трендовые темы
              </h2>
              <button
                onClick={loadTopics}
                disabled={loading || generating !== null}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Загрузить
              </button>
            </div>

            {loading && topics.length === 0 ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Загружаем темы...</p>
              </div>
            ) : topics.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Нажмите "Загрузить" для получения трендовых тем из HackerNews
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {topics.map((topic) => (
                  <div
                    key={topic.id}
                    className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 hover:shadow-md transition"
                  >
                    <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
                      {topic.title}
                    </h3>
                    <p className="text-sm text-gray-600 mb-2 line-clamp-1">
                      {topic.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded">
                          {topic.popularitySource}
                        </span>
                        <span className="text-gray-500 flex items-center gap-1">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          {topic.popularity}
                        </span>
                      </div>
                      <button
                        onClick={() => generateQuizzes(topic.id)}
                        disabled={generating !== null}
                        className="px-3 py-1 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-1"
                      >
                        {generating === topic.id ? (
                          <>
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                            <span>Создаём...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3 h-3" />
                            <span>Создать квизы</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Созданные квизы */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-gray-800">
                Мои квизы
              </h2>
              <Link
                href="/editor"
                className="text-indigo-600 hover:text-indigo-800 text-sm font-medium flex items-center gap-1"
              >
                <Edit className="w-4 h-4" />
                Все квизы
              </Link>
            </div>

            {quizzes.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Пока нет созданных квизов. Создайте первый из трендовой темы!
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {quizzes.map((quiz) => {
                  const latestAttempt = quiz.attempts?.[0];
                  const hasAttempts = quiz._count.attempts > 0;
                  const percentage = latestAttempt
                    ? Math.round((latestAttempt.score / latestAttempt.totalQuestions) * 100)
                    : 0;

                  return (
                    <div
                      key={quiz.id}
                      className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 hover:shadow-md transition"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 line-clamp-2">
                            {quiz.title}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded">
                              {getMechanicLabel(quiz.mechanic)}
                            </span>
                            <span className="text-xs text-gray-500">
                              {quiz._count.questions} вопросов
                            </span>
                            {hasAttempts && (
                              <span className="text-xs text-gray-500">
                                • {quiz._count.attempts} {quiz._count.attempts === 1 ? 'попытка' : 'попыток'}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className={`ml-2 px-2 py-1 rounded text-xs whitespace-nowrap ${
                          quiz.status === 'ready'
                            ? 'bg-green-100 text-green-800'
                            : quiz.status === 'published'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {quiz.status}
                        </span>
                      </div>

                      {/* Результат последней попытки */}
                      {latestAttempt && (
                        <div className="mb-3 p-3 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-100">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Trophy className={`w-4 h-4 ${
                                percentage >= 80 ? 'text-yellow-500' :
                                percentage >= 60 ? 'text-gray-400' :
                                'text-orange-500'
                              }`} />
                              <span className="text-sm font-medium text-gray-700">
                                Последний результат:
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-lg font-bold text-indigo-600">
                                {percentage}%
                              </span>
                              <span className="text-xs text-gray-600">
                                ({latestAttempt.score}/{latestAttempt.totalQuestions})
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Link
                          href={`/play?quizId=${quiz.id}`}
                          className="flex-1 px-3 py-2 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700 flex items-center justify-center gap-1"
                        >
                          {hasAttempts ? (
                            <>
                              <RotateCcw className="w-3 h-3" />
                              Пройти заново
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3" />
                              Пройти
                            </>
                          )}
                        </Link>
                        <Link
                          href={`/edit?quizId=${quiz.id}`}
                          className="px-3 py-2 bg-gray-200 text-gray-700 text-sm rounded hover:bg-gray-300 flex items-center gap-1"
                        >
                          <Edit className="w-3 h-3" />
                          Редактировать
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Инструкции */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">
            Быстрый старт
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-indigo-50 rounded-lg">
              <div className="text-3xl font-bold text-indigo-600 mb-2">1</div>
              <h4 className="font-semibold text-gray-900 mb-1">Загрузите темы</h4>
              <p className="text-sm text-gray-600">
                Нажмите "Загрузить" чтобы получить трендовые темы из HackerNews
              </p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <div className="text-3xl font-bold text-green-600 mb-2">2</div>
              <h4 className="font-semibold text-gray-900 mb-1">Создайте квизы</h4>
              <p className="text-sm text-gray-600">
                AI сгенерирует 5 различных квизов по выбранной теме
              </p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg">
              <div className="text-3xl font-bold text-purple-600 mb-2">3</div>
              <h4 className="font-semibold text-gray-900 mb-1">Редактируйте и играйте</h4>
              <p className="text-sm text-gray-600">
                Отредактируйте вопросы или сразу пройдите квиз
              </p>
            </div>
          </div>
        </div>

        <footer className="text-center text-gray-600 text-sm mt-8">
          <p>Фабрика опросников • MVP • Next.js + Prisma 6 + Groq AI • 2026</p>
        </footer>
      </div>
    </div>
  );
}

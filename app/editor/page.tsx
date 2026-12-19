'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Edit2, Check, X, ExternalLink, Save, ChevronLeft } from 'lucide-react';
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
  source: {
    url: string;
    title: string;
  } | null;
}

interface Quiz {
  id: string;
  title: string;
  description: string | null;
  mechanic: string;
  status: string;
  topic: {
    id: string;
    title: string;
  };
  questions: Question[];
}

function EditorPageContent() {
  const searchParams = useSearchParams();
  const topicId = searchParams.get('topicId');

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<string | null>(null);
  const [editedQuestionText, setEditedQuestionText] = useState('');
  const [editingAnswer, setEditingAnswer] = useState<string | null>(null);
  const [editedAnswerText, setEditedAnswerText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchQuizzes();
  }, [topicId]);

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const url = topicId
        ? `/api/quizzes?topicId=${topicId}`
        : '/api/quizzes';
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        setQuizzes(data.data);
        if (data.data.length > 0 && !selectedQuiz) {
          setSelectedQuiz(data.data[0]);
        }
      }
    } catch (error) {
      console.error('Failed to fetch quizzes:', error);
    } finally {
      setLoading(false);
    }
  };

  const startEditingQuestion = (questionId: string, currentText: string) => {
    setEditingQuestion(questionId);
    setEditedQuestionText(currentText);
  };

  const startEditingAnswer = (answerId: string, currentText: string) => {
    setEditingAnswer(answerId);
    setEditedAnswerText(currentText);
  };

  const cancelEditing = () => {
    setEditingQuestion(null);
    setEditedQuestionText('');
    setEditingAnswer(null);
    setEditedAnswerText('');
  };

  const saveQuestion = async (questionId: string) => {
    if (!editedQuestionText.trim()) return;

    // Optimistic update - update UI immediately
    setQuizzes(prev => prev.map(quiz => ({
      ...quiz,
      questions: quiz.questions.map(q =>
        q.id === questionId ? { ...q, text: editedQuestionText.trim() } : q
      )
    })));

    if (selectedQuiz) {
      setSelectedQuiz(prev => prev ? {
        ...prev,
        questions: prev.questions.map(q =>
          q.id === questionId ? { ...q, text: editedQuestionText.trim() } : q
        )
      } : null);
    }

    setEditingQuestion(null);
    setEditedQuestionText('');

    setSaving(true);
    try {
      const response = await fetch(`/api/questions/${questionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: editedQuestionText.trim() }),
      });
      const data = await response.json();
      if (!data.success) {
        // Rollback on error
        await fetchQuizzes();
        alert('Не удалось сохранить изменения');
      }
    } catch (error) {
      // Rollback on error
      await fetchQuizzes();
      console.error('Failed to update question:', error);
      alert('Не удалось сохранить изменения');
    } finally {
      setSaving(false);
    }
  };

  const saveAnswer = async (answerId: string) => {
    if (!editedAnswerText.trim()) return;

    // Optimistic update - update UI immediately
    setQuizzes(prev => prev.map(quiz => ({
      ...quiz,
      questions: quiz.questions.map(q => ({
        ...q,
        answers: q.answers.map(a =>
          a.id === answerId ? { ...a, text: editedAnswerText.trim() } : a
        )
      }))
    })));

    if (selectedQuiz) {
      setSelectedQuiz(prev => prev ? {
        ...prev,
        questions: prev.questions.map(q => ({
          ...q,
          answers: q.answers.map(a =>
            a.id === answerId ? { ...a, text: editedAnswerText.trim() } : a
          )
        }))
      } : null);
    }

    setEditingAnswer(null);
    setEditedAnswerText('');

    setSaving(true);
    try {
      const response = await fetch(`/api/answers/${answerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: editedAnswerText.trim() }),
      });
      const data = await response.json();
      if (!data.success) {
        // Rollback on error
        await fetchQuizzes();
        alert('Не удалось сохранить изменения');
      }
    } catch (error) {
      // Rollback on error
      await fetchQuizzes();
      console.error('Failed to update answer:', error);
      alert('Не удалось сохранить изменения');
    } finally {
      setSaving(false);
    }
  };

  const toggleAnswerCorrectness = async (answerId: string, currentValue: boolean) => {
    const newValue = !currentValue;

    // Optimistic update - update UI immediately
    setQuizzes(prev => prev.map(quiz => ({
      ...quiz,
      questions: quiz.questions.map(q => ({
        ...q,
        answers: q.answers.map(a =>
          a.id === answerId ? { ...a, isCorrect: newValue } : a
        )
      }))
    })));

    if (selectedQuiz) {
      setSelectedQuiz(prev => prev ? {
        ...prev,
        questions: prev.questions.map(q => ({
          ...q,
          answers: q.answers.map(a =>
            a.id === answerId ? { ...a, isCorrect: newValue } : a
          )
        }))
      } : null);
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/answers/${answerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCorrect: newValue }),
      });
      const data = await response.json();
      if (!data.success) {
        // Rollback on error
        await fetchQuizzes();
        alert('Не удалось изменить правильность ответа');
      }
    } catch (error) {
      // Rollback on error
      await fetchQuizzes();
      console.error('Failed to toggle answer:', error);
      alert('Не удалось изменить правильность ответа');
    } finally {
      setSaving(false);
    }
  };

  const updateQuizStatus = async (quizId: string, status: string) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/quizzes/${quizId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (data.success) {
        await fetchQuizzes();
        setSelectedQuiz(data.data);
      }
    } catch (error) {
      console.error('Failed to update quiz:', error);
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'ready': return 'bg-green-100 text-green-800';
      case 'published': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getMechanicLabel = (mechanic: string) => {
    const labels: Record<string, string> = {
      'multiple_choice': 'Множественный выбор',
      'true_false': 'Правда/Ложь',
      'image_guess': 'Угадай по картинке',
      'fill_blank': 'Заполни пропуск',
      'ranking': 'Расположи по порядку'
    };
    return labels[mechanic] || mechanic;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Загружаем квизы...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/" className="text-gray-600 hover:text-gray-900">
                <ChevronLeft className="w-6 h-6" />
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">
                Редактор квизов
              </h1>
            </div>
            {selectedQuiz && (
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedQuiz.status)}`}>
                  {selectedQuiz.status}
                </span>
                {selectedQuiz.status === 'draft' && (
                  <button
                    onClick={() => updateQuizStatus(selectedQuiz.id, 'ready')}
                    disabled={saving}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    Пометить готовым
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sidebar - список квизов */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <h2 className="font-semibold text-gray-900">
                  Квизы ({quizzes.length})
                </h2>
              </div>
              <div className="divide-y divide-gray-200">
                {quizzes.map((quiz) => (
                  <button
                    key={quiz.id}
                    onClick={() => setSelectedQuiz(quiz)}
                    className={`w-full text-left p-4 hover:bg-gray-50 transition ${
                      selectedQuiz?.id === quiz.id ? 'bg-indigo-50' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900 line-clamp-2">
                          {quiz.title}
                        </h3>
                        <p className="text-sm text-gray-500 mt-1">
                          {getMechanicLabel(quiz.mechanic)}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {quiz.questions.length} вопросов
                        </p>
                      </div>
                      <span className={`ml-2 px-2 py-1 rounded text-xs ${getStatusColor(quiz.status)}`}>
                        {quiz.status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main content - детали квиза */}
          <div className="lg:col-span-2">
            {selectedQuiz ? (
              <div className="bg-white rounded-lg shadow">
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">
                        {selectedQuiz.title}
                      </h2>
                      <p className="text-gray-600 mt-2">
                        {selectedQuiz.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">
                      {getMechanicLabel(selectedQuiz.mechanic)}
                    </span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                      Тема: {selectedQuiz.topic.title}
                    </span>
                  </div>
                </div>

                {/* Вопросы */}
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Вопросы ({selectedQuiz.questions.length})
                  </h3>
                  <div className="space-y-6">
                    {selectedQuiz.questions.map((question, qIndex) => (
                      <div
                        key={question.id}
                        className="border border-gray-200 rounded-lg p-4"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm font-medium">
                                Вопрос {qIndex + 1}
                              </span>
                              {question.source && (
                                <a
                                  href={question.source.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Источник: {question.source.title}
                                </a>
                              )}
                            </div>
                            {editingQuestion === question.id ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={editedQuestionText}
                                  onChange={(e) => setEditedQuestionText(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      saveQuestion(question.id);
                                    }
                                    if (e.key === 'Escape') {
                                      cancelEditing();
                                    }
                                  }}
                                  className="flex-1 px-3 py-2 text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                  disabled={saving}
                                  autoFocus
                                />
                                <button
                                  onClick={() => saveQuestion(question.id)}
                                  disabled={saving || !editedQuestionText.trim()}
                                  className="p-2 text-green-600 hover:bg-green-50 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <Check className="w-5 h-5" />
                                </button>
                                <button
                                  onClick={cancelEditing}
                                  disabled={saving}
                                  className="p-2 text-red-600 hover:bg-red-50 rounded disabled:opacity-50"
                                >
                                  <X className="w-5 h-5" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-start gap-2">
                                <p className="flex-1 text-gray-900">
                                  {question.text}
                                </p>
                                <button
                                  onClick={() => startEditingQuestion(question.id, question.text)}
                                  className="p-1 text-gray-400 hover:text-indigo-600 transition"
                                  disabled={saving}
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Изображение вопроса */}
                        {question.imageUrl && (
                          <div className="mb-3">
                            <img
                              src={question.imageUrl}
                              alt="Question image"
                              className="w-full max-h-48 object-cover rounded-lg border border-gray-200"
                            />
                          </div>
                        )}

                        {/* Ответы */}
                        <div className="ml-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {question.answers.map((answer, aIndex) => (
                            <div key={answer.id}>
                              <div
                                className={`p-3 rounded transition ${
                                  answer.isCorrect
                                    ? 'bg-green-50 border-2 border-green-200'
                                    : 'bg-gray-50 border-2 border-gray-200'
                                }`}
                              >
                                {answer.imageUrl && (
                                  <div className="mb-2 relative aspect-video w-full overflow-hidden rounded bg-gray-100">
                                    <img
                                      src={answer.imageUrl}
                                      alt={answer.text}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                )}
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium text-gray-500">
                                    {String.fromCharCode(65 + aIndex)}.
                                  </span>
                                  {editingAnswer === answer.id ? (
                                    <>
                                      <input
                                        type="text"
                                        value={editedAnswerText}
                                        onChange={(e) => setEditedAnswerText(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            saveAnswer(answer.id);
                                          }
                                          if (e.key === 'Escape') {
                                            cancelEditing();
                                          }
                                        }}
                                        className="flex-1 px-2 py-1 text-sm text-gray-900 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                        disabled={saving}
                                        autoFocus
                                      />
                                      <button
                                        onClick={() => saveAnswer(answer.id)}
                                        disabled={saving || !editedAnswerText.trim()}
                                        className="p-1 text-green-600 hover:bg-green-100 rounded disabled:opacity-50"
                                      >
                                        <Check className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={cancelEditing}
                                        disabled={saving}
                                        className="p-1 text-red-600 hover:bg-red-100 rounded disabled:opacity-50"
                                      >
                                        <X className="w-4 h-4" />
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <span className={`flex-1 text-sm ${answer.isCorrect ? 'text-green-900 font-medium' : 'text-gray-900'}`}>
                                        {answer.text}
                                      </span>
                                      <button
                                        onClick={() => startEditingAnswer(answer.id, answer.text)}
                                        className="p-1 text-gray-400 hover:text-indigo-600 transition"
                                        disabled={saving}
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => toggleAnswerCorrectness(answer.id, answer.isCorrect)}
                                        className={`p-1 rounded transition ${
                                          answer.isCorrect
                                            ? 'text-green-600 hover:bg-green-100'
                                            : 'text-gray-400 hover:bg-gray-200'
                                        }`}
                                        disabled={saving}
                                        title={answer.isCorrect ? 'Пометить неправильным' : 'Пометить правильным'}
                                      >
                                        <Check className="w-4 h-4" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <p className="text-gray-500">Выберите квиз для редактирования</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Загружаем редактор...</p>
        </div>
      </div>
    }>
      <EditorPageContent />
    </Suspense>
  );
}

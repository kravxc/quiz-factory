'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Check, X, ChevronRight, Trophy, Home, GripVertical } from 'lucide-react';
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
  answers: Answer[];
}

interface Quiz {
  id: string;
  title: string;
  description: string | null;
  mechanic: string;
  questions: Question[];
}

function PlayPageContent() {
  const searchParams = useSearchParams();
  const quizId = searchParams.get('quizId');

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [rankedAnswers, setRankedAnswers] = useState<Answer[]>([]);
  const [draggedItem, setDraggedItem] = useState<number | null>(null);
  const [userAnswers, setUserAnswers] = useState<Array<{ questionId: string; answerId: string; isCorrect: boolean; timeSpent: number }>>([]);
  const [showResult, setShowResult] = useState(false);
  const [loading, setLoading] = useState(true);
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [attemptId, setAttemptId] = useState<string | null>(null);

  useEffect(() => {
    if (quizId) {
      fetchQuiz();
    }
  }, [quizId]);

  // Initialize ranked answers when question changes
  useEffect(() => {
    if (quiz && quiz.mechanic === 'ranking') {
      const currentQuestion = quiz.questions[currentQuestionIndex];
      // Shuffle answers for ranking questions
      const shuffled = [...currentQuestion.answers].sort(() => Math.random() - 0.5);
      setRankedAnswers(shuffled);
    }
  }, [quiz, currentQuestionIndex]);

  const fetchQuiz = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/quizzes/${quizId}`);
      const data = await response.json();
      if (data.success) {
        setQuiz(data.data);
        setQuestionStartTime(Date.now());
      }
    } catch (error) {
      console.error('Failed to fetch quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerSelect = (answerId: string) => {
    setSelectedAnswer(answerId);
  };

  // Drag and drop handlers for ranking questions
  const handleDragStart = (index: number) => {
    setDraggedItem(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedItem === null || draggedItem === index) return;

    const newAnswers = [...rankedAnswers];
    const draggedAnswer = newAnswers[draggedItem];
    newAnswers.splice(draggedItem, 1);
    newAnswers.splice(index, 0, draggedAnswer);

    setRankedAnswers(newAnswers);
    setDraggedItem(index);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
  };

  const handleNext = () => {
    if (!quiz) return;

    const currentQuestion = quiz.questions[currentQuestionIndex];

    // For ranking questions
    if (quiz.mechanic === 'ranking') {
      if (rankedAnswers.length === 0) return;

      // Check if order is correct
      const correctOrder = currentQuestion.answers
        .sort((a, b) => a.order - b.order)
        .map(a => a.id);
      const userOrder = rankedAnswers.map(a => a.id);
      const isCorrect = JSON.stringify(correctOrder) === JSON.stringify(userOrder);

      const timeSpent = Date.now() - questionStartTime;

      const newAnswer = {
        questionId: currentQuestion.id,
        answerId: rankedAnswers[0].id, // Store first answer as reference
        isCorrect,
        timeSpent
      };

      setUserAnswers([...userAnswers, newAnswer]);

      // Move to next question or complete
      if (currentQuestionIndex < quiz.questions.length - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
        setRankedAnswers([]);
        setQuestionStartTime(Date.now());
      } else {
        completeQuiz([...userAnswers, newAnswer]);
      }
      return;
    }

    // For other question types
    if (!selectedAnswer) return;

    const selectedAnswerObj = currentQuestion.answers.find(a => a.id === selectedAnswer);
    const timeSpent = Date.now() - questionStartTime;

    // Сохраняем ответ
    const newAnswer = {
      questionId: currentQuestion.id,
      answerId: selectedAnswer,
      isCorrect: selectedAnswerObj?.isCorrect || false,
      timeSpent
    };

    setUserAnswers([...userAnswers, newAnswer]);

    // Переход к следующему вопросу или завершение
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer(null);
      setQuestionStartTime(Date.now());
    } else {
      // Завершение квиза
      completeQuiz([...userAnswers, newAnswer]);
    }
  };

  const completeQuiz = async (finalAnswers: typeof userAnswers) => {
    if (!quiz) return;

    const score = finalAnswers.filter(a => a.isCorrect).length;

    try {
      const response = await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quizId: quiz.id,
          score,
          totalQuestions: quiz.questions.length,
          userAnswers: finalAnswers
        })
      });

      const data = await response.json();
      if (data.success) {
        setAttemptId(data.data.id);
      }
    } catch (error) {
      console.error('Failed to save attempt:', error);
    }

    setShowResult(true);
  };

  const restartQuiz = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setRankedAnswers([]);
    setUserAnswers([]);
    setShowResult(false);
    setQuestionStartTime(Date.now());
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

  if (showResult) {
    const score = userAnswers.filter(a => a.isCorrect).length;
    const percentage = Math.round((score / quiz.questions.length) * 100);

    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-100 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-indigo-100 rounded-full mb-4">
              <Trophy className="w-10 h-10 text-indigo-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Квиз завершён!
            </h1>
            <p className="text-gray-600">{quiz.title}</p>
          </div>

          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-6 mb-6">
            <div className="text-center text-white">
              <div className="text-6xl font-bold mb-2">
                {percentage}%
              </div>
              <p className="text-lg opacity-90">
                Правильных ответов: {score} из {quiz.questions.length}
              </p>
            </div>
          </div>

          <div className="space-y-4 mb-6">
            {quiz.questions.map((question, index) => {
              const userAnswer = userAnswers[index];
              const correctAnswer = question.answers.find(a => a.isCorrect);

              return (
                <div
                  key={question.id}
                  className={`p-4 rounded-lg border-2 ${
                    userAnswer.isCorrect
                      ? 'border-green-200 bg-green-50'
                      : 'border-red-200 bg-red-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-1 ${userAnswer.isCorrect ? 'text-green-600' : 'text-red-600'}`}>
                      {userAnswer.isCorrect ? (
                        <Check className="w-5 h-5" />
                      ) : (
                        <X className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 mb-2">
                        {index + 1}. {question.text}
                      </p>
                      {!userAnswer.isCorrect && (
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Правильный ответ:</span> {correctAnswer?.text}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-4">
            <button
              onClick={restartQuiz}
              className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
            >
              Пройти заново
            </button>
            <Link
              href="/"
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 transition font-medium text-center flex items-center justify-center gap-2"
            >
              <Home className="w-5 h-5" />
              На главную
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-lg font-semibold text-gray-900 truncate">
              {quiz.title}
            </h1>
            <span className="text-sm text-gray-600 whitespace-nowrap ml-4">
              {currentQuestionIndex + 1} / {quiz.questions.length}
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Question */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="mb-8">
            <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm font-medium">
              Вопрос {currentQuestionIndex + 1}
            </span>
            <h2 className="text-2xl font-bold text-gray-900 mt-4">
              {currentQuestion.text}
            </h2>
          </div>

          {currentQuestion.imageUrl && (
            <div className="mb-6">
              <img
                src={currentQuestion.imageUrl}
                alt="Question"
                className="w-full max-h-64 object-cover rounded-lg"
              />
            </div>
          )}

          {/* Ranking questions - drag and drop */}
          {quiz.mechanic === 'ranking' ? (
            <div className="space-y-3 mb-8">
              <p className="text-sm text-gray-600 mb-4">
                Перетащите варианты в правильном порядке
              </p>
              {rankedAnswers.map((answer, index) => (
                <div
                  key={answer.id}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`flex items-center gap-3 p-4 bg-white border-2 rounded-lg cursor-move transition ${
                    draggedItem === index
                      ? 'border-indigo-600 shadow-lg opacity-50'
                      : 'border-gray-200 hover:border-indigo-300'
                  }`}
                >
                  <GripVertical className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-semibold flex-shrink-0">
                    {index + 1}
                  </div>
                  <span className="text-gray-900 flex-1">{answer.text}</span>
                </div>
              ))}
            </div>
          ) : (
            /* Regular questions - buttons */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              {currentQuestion.answers.map((answer, index) => (
                <button
                  key={answer.id}
                  onClick={() => handleAnswerSelect(answer.id)}
                  className={`p-4 rounded-lg border-2 transition ${
                    selectedAnswer === answer.id
                      ? 'border-indigo-600 bg-indigo-50'
                      : 'border-gray-200 hover:border-indigo-300 bg-white'
                  }`}
                >
                  {answer.imageUrl ? (
                    <div className="space-y-3">
                      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-gray-100">
                        <img
                          src={answer.imageUrl}
                          alt={answer.text}
                          className="w-full h-full object-cover"
                        />
                        <div className={`absolute top-2 left-2 w-8 h-8 rounded-full border-2 flex items-center justify-center font-semibold ${
                          selectedAnswer === answer.id
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-gray-300 bg-white text-gray-600'
                        }`}>
                          {String.fromCharCode(65 + index)}
                        </div>
                      </div>
                      <span className="text-sm text-gray-900 font-medium block text-center">
                        {answer.text}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-semibold ${
                        selectedAnswer === answer.id
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-gray-300 text-gray-600'
                      }`}>
                        {String.fromCharCode(65 + index)}
                      </div>
                      <span className="text-gray-900">{answer.text}</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={handleNext}
            disabled={quiz.mechanic === 'ranking' ? rankedAnswers.length === 0 : !selectedAnswer}
            className="w-full px-6 py-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium flex items-center justify-center gap-2"
          >
            {currentQuestionIndex < quiz.questions.length - 1 ? (
              <>
                Следующий вопрос
                <ChevronRight className="w-5 h-5" />
              </>
            ) : (
              <>
                Завершить квиз
                <Check className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PlayPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Загружаем квиз...</p>
        </div>
      </div>
    }>
      <PlayPageContent />
    </Suspense>
  );
}

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Изображения из папки public
const IMAGES = [
  '/data-center.jpeg',
  '/moving_truck.jpeg',
  '/press_conference.jpeg',
  '/office_party.webp',
];

async function addImagesToImageGuessQuiz() {
  try {
    // Найти первый квиз с механикой image_guess
    const quiz = await prisma.quiz.findFirst({
      where: {
        mechanic: 'image_guess',
      },
      include: {
        questions: {
          include: {
            answers: {
              orderBy: {
                order: 'asc',
              },
            },
          },
          orderBy: {
            order: 'asc',
          },
        },
      },
    });

    if (!quiz) {
      console.log('❌ Квиз с механикой image_guess не найден');
      console.log('Сначала создайте квизы через API: POST /api/quizzes/generate');
      return;
    }

    console.log(`✅ Найден квиз: "${quiz.title}"`);
    console.log(`📝 Вопросов: ${quiz.questions.length}`);

    // Взять первый вопрос
    const firstQuestion = quiz.questions[0];
    if (!firstQuestion) {
      console.log('❌ В квизе нет вопросов');
      return;
    }

    console.log(`\n📌 Обновляем вопрос: "${firstQuestion.text}"`);
    console.log(`📊 Ответов: ${firstQuestion.answers.length}`);

    // Добавить изображения к ответам
    for (let i = 0; i < firstQuestion.answers.length && i < IMAGES.length; i++) {
      const answer = firstQuestion.answers[i];
      await prisma.answer.update({
        where: { id: answer.id },
        data: { imageUrl: IMAGES[i] },
      });
      console.log(`  ✓ Ответ ${i + 1}: ${answer.text} → ${IMAGES[i]}`);
    }

    console.log('\n✅ Изображения успешно добавлены!');
    console.log(`\n🎮 Теперь можно играть:`);
    console.log(`   http://localhost:3000/play?quizId=${quiz.id}`);
  } catch (error) {
    console.error('❌ Ошибка:', error);
  } finally {
    await prisma.$disconnect();
  }
}

addImagesToImageGuessQuiz();

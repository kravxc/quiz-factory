import { PrismaClient } from '@prisma/client';
import { searchUnsplashPhotos, downloadUnsplashPhoto } from '../lib/services/unsplash';

const prisma = new PrismaClient();

async function fixImageGuessQuizzes() {
  console.log('🔍 Ищем квизы с механикой "image_guess" без изображений...\n');

  const quizzes = await prisma.quiz.findMany({
    where: { mechanic: 'image_guess' },
    include: {
      questions: {
        include: {
          answers: true
        },
        orderBy: { order: 'asc' }
      }
    }
  });

  for (const quiz of quizzes) {
    console.log(`\n📝 Проверяем квиз: "${quiz.title}"`);

    let needsFix = false;
    for (const question of quiz.questions) {
      const answersWithoutImages = question.answers.filter(a => !a.imageUrl);
      if (answersWithoutImages.length > 0) {
        needsFix = true;
        break;
      }
    }

    if (!needsFix) {
      console.log('   ✅ Все ответы уже имеют изображения');
      continue;
    }

    console.log('   ⚠️  Найдены ответы без изображений. Добавляем...');

    for (const question of quiz.questions) {
      console.log(`\n   📌 Вопрос: "${question.text}"`);

      const answersWithoutImages = question.answers.filter(a => !a.imageUrl);
      if (answersWithoutImages.length === 0) {
        console.log('      ✅ Все ответы уже имеют изображения');
        continue;
      }

      // Генерируем поисковый запрос на основе текста вопроса и ответа
      for (const answer of answersWithoutImages) {
        try {
          const searchQuery = `${answer.text}`;
          console.log(`      🔎 Ищем изображение для: "${answer.text}"`);

          const photos = await searchUnsplashPhotos(searchQuery, 1);

          if (photos.length === 0) {
            console.log(`      ⚠️  Изображение не найдено для "${answer.text}"`);
            continue;
          }

          const photo = photos[0];
          const filename = `q_${quiz.id.substring(0, 8)}_qst${question.order + 1}_ans${answer.order + 1}.jpg`;

          const imageUrl = await downloadUnsplashPhoto(
            photo.urls.regular,
            filename
          );

          await prisma.answer.update({
            where: { id: answer.id },
            data: { imageUrl }
          });

          console.log(`      ✅ Добавлено: ${imageUrl}`);

          // Задержка между запросами к API
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          console.error(`      ❌ Ошибка для "${answer.text}":`, error);
        }
      }
    }

    console.log(`\n   ✅ Квиз "${quiz.title}" обновлён!`);
  }

  console.log('\n✨ Готово! Все квизы "По картинке" теперь имеют изображения.');
  await prisma.$disconnect();
}

fixImageGuessQuizzes().catch((error) => {
  console.error('❌ Ошибка:', error);
  process.exit(1);
});

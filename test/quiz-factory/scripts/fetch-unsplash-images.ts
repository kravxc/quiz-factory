import { PrismaClient } from '@prisma/client';
import { searchUnsplashPhotos, downloadUnsplashPhoto } from '../lib/services/unsplash';

const prisma = new PrismaClient();

// Маппинг вопросов на поисковые запросы Unsplash
const QUIZ_IMAGE_QUERIES: Record<string, string[]> = {
  // Релокация компаний
  'company moving': [
    'moving truck business',
    'office relocation',
    'data center building',
    'corporate press conference'
  ],

  // Anna's Archive
  'archive screenshot': [
    'website shutdown banner',
    'digital library interface',
    'error 404 page',
    'legal document copyright'
  ],

  // Технические диаграммы
  'blocked image': [
    'gpu chip diagram',
    'nvidia graphics card',
    'ai neural network diagram',
    'cloud computing infrastructure'
  ],

  // Дата-центры
  'data center': [
    'data center canada flag',
    'server room technology',
    'modern data center',
    'cloud server infrastructure'
  ],

  // Индустрии
  'industry sector': [
    'ecommerce online shopping',
    'social media networking',
    'online gaming esports',
    'cloud storage server'
  ],

  // Логотипы компаний
  'company logo': [
    'meta facebook logo',
    'shopify logo',
    'tesla logo',
    'bank building corporate'
  ]
};

async function fetchImagesForQuiz(quizId: string, quizTitle: string, queries: string[]) {
  console.log(`\n📸 Загружаем изображения для: ${quizTitle}`);

  const downloadedImages: string[] = [];

  for (let i = 0; i < queries.length; i++) {
    try {
      console.log(`   ${i + 1}. Поиск: "${queries[i]}"...`);

      const photos = await searchUnsplashPhotos(queries[i], 1);

      if (photos.length === 0) {
        console.log(`   ⚠️  Изображение не найдено, пропускаем`);
        continue;
      }

      const photo = photos[0];
      const filename = `quiz_${quizId.substring(0, 8)}_${i + 1}.jpg`;

      const localPath = await downloadUnsplashPhoto(
        photo.urls.regular,
        filename
      );

      downloadedImages.push(localPath);

      console.log(`   ✓ ${filename} (by ${photo.user.name})`);

      // Respecting Unsplash API rate limits (50 requests/hour)
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error) {
      console.error(`   ✗ Ошибка при загрузке изображения ${i + 1}:`, error);
    }
  }

  return downloadedImages;
}

async function assignImagesToAnswers(quizId: string, imagePaths: string[]) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      questions: {
        include: {
          answers: { orderBy: { order: 'asc' } }
        },
        orderBy: { order: 'asc' }
      }
    }
  });

  if (!quiz || quiz.questions.length === 0) {
    console.log('   ⚠️  Квиз или вопросы не найдены');
    return;
  }

  // Привязываем изображения ко ВСЕМ вопросам квиза
  for (const question of quiz.questions) {
    for (let i = 0; i < question.answers.length && i < imagePaths.length; i++) {
      await prisma.answer.update({
        where: { id: question.answers[i].id },
        data: { imageUrl: imagePaths[i] }
      });
    }
  }

  console.log(`   ✓ Изображения привязаны ко всем ${quiz.questions.length} вопросам`);
}

async function main() {
  console.log('🎨 UNSPLASH IMAGE DOWNLOADER\n');
  console.log('=' .repeat(80));

  const quizzes = await prisma.quiz.findMany({
    where: {
      mechanic: 'image_guess',
      questions: {
        some: {
          answers: {
            some: {
              imageUrl: null
            }
          }
        }
      }
    },
    include: {
      questions: {
        include: {
          answers: true
        },
        orderBy: { order: 'asc' }
      }
    }
  });

  console.log(`\nНайдено квизов без изображений: ${quizzes.length}\n`);

  if (quizzes.length === 0) {
    console.log('✅ Все квизы уже имеют изображения!');
    return;
  }

  // Определяем категорию квиза по названию
  for (const quiz of quizzes) {
    let queries: string[] = [];

    const title = quiz.title.toLowerCase();

    if (title.includes('moving') || title.includes('relocation') || title.includes('leaving')) {
      queries = QUIZ_IMAGE_QUERIES['company moving'];
    } else if (title.includes('archive') || title.includes('screenshot')) {
      queries = QUIZ_IMAGE_QUERIES['archive screenshot'];
    } else if (title.includes('blocked') || title.includes('gpu')) {
      queries = QUIZ_IMAGE_QUERIES['blocked image'];
    } else if (title.includes('data center') || title.includes('datacenter')) {
      queries = QUIZ_IMAGE_QUERIES['data center'];
    } else if (title.includes('industry') || title.includes('sector')) {
      queries = QUIZ_IMAGE_QUERIES['industry sector'];
    } else if (title.includes('logo')) {
      queries = QUIZ_IMAGE_QUERIES['company logo'];
    } else {
      // Дефолтные изображения
      queries = QUIZ_IMAGE_QUERIES['company moving'];
    }

    const imagePaths = await fetchImagesForQuiz(quiz.id, quiz.title, queries);

    if (imagePaths.length > 0) {
      await assignImagesToAnswers(quiz.id, imagePaths);
    }
  }

  console.log('\n' + '=' .repeat(80));
  console.log('✅ Загрузка завершена!\n');
  console.log('📌 Не забудьте указать attribution для Unsplash:');
  console.log('   https://unsplash.com/license\n');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

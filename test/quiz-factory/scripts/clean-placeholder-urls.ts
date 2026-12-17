import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanPlaceholderUrls() {
  try {
    console.log('🔍 Ищем placeholder URL в базе данных...\n');

    // Найти все вопросы с placeholder URL
    const questionsWithPlaceholders = await prisma.question.findMany({
      where: {
        imageUrl: {
          contains: 'example.com',
        },
      },
    });

    // Найти все ответы с placeholder URL
    const answersWithPlaceholders = await prisma.answer.findMany({
      where: {
        imageUrl: {
          contains: 'example.com',
        },
      },
    });

    console.log(`📊 Найдено:`);
    console.log(`   Вопросов с placeholder URL: ${questionsWithPlaceholders.length}`);
    console.log(`   Ответов с placeholder URL: ${answersWithPlaceholders.length}\n`);

    if (questionsWithPlaceholders.length === 0 && answersWithPlaceholders.length === 0) {
      console.log('✅ Placeholder URL не найдены!');
      return;
    }

    // Очистить вопросы
    if (questionsWithPlaceholders.length > 0) {
      console.log('🧹 Очищаем вопросы...');
      await prisma.question.updateMany({
        where: {
          imageUrl: {
            contains: 'example.com',
          },
        },
        data: {
          imageUrl: null,
        },
      });
      console.log(`   ✓ Очищено ${questionsWithPlaceholders.length} вопросов`);
    }

    // Очистить ответы
    if (answersWithPlaceholders.length > 0) {
      console.log('🧹 Очищаем ответы...');
      await prisma.answer.updateMany({
        where: {
          imageUrl: {
            contains: 'example.com',
          },
        },
        data: {
          imageUrl: null,
        },
      });
      console.log(`   ✓ Очищено ${answersWithPlaceholders.length} ответов`);
    }

    console.log('\n✅ Все placeholder URL успешно удалены!');
    console.log('\n💡 Теперь можете добавить реальные изображения через:');
    console.log('   npm run add-images');
  } catch (error) {
    console.error('❌ Ошибка:', error);
  } finally {
    await prisma.$disconnect();
  }
}

cleanPlaceholderUrls();

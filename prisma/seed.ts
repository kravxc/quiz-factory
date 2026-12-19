import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Check if data already exists
  const existingQuizzes = await prisma.quiz.count();
  if (existingQuizzes > 0) {
    console.log('✅ Database already seeded, skipping...');
    return;
  }

  // Create sample topic
  const topic = await prisma.topic.create({
    data: {
      title: 'Introduction to Web Development',
      description: 'Learn the basics of web development with HTML, CSS, and JavaScript',
      popularity: 100,
      popularitySource: 'Sample Data',
    },
  });

  console.log('✅ Created topic:', topic.title);

  // Create Multiple Choice Quiz
  const multipleChoiceQuiz = await prisma.quiz.create({
    data: {
      topicId: topic.id,
      title: 'Web Development Basics',
      description: 'Test your knowledge of HTML, CSS, and JavaScript',
      mechanic: 'multiple_choice',
      status: 'ready',
      questions: {
        create: [
          {
            text: 'What does HTML stand for?',
            order: 0,
            difficulty: 1,
            answers: {
              create: [
                { text: 'Hyper Text Markup Language', isCorrect: true, order: 0 },
                { text: 'High Tech Modern Language', isCorrect: false, order: 1 },
                { text: 'Home Tool Markup Language', isCorrect: false, order: 2 },
                { text: 'Hyperlinks and Text Markup Language', isCorrect: false, order: 3 },
              ],
            },
          },
          {
            text: 'Which CSS property is used to change text color?',
            order: 1,
            difficulty: 1,
            answers: {
              create: [
                { text: 'color', isCorrect: true, order: 0 },
                { text: 'text-color', isCorrect: false, order: 1 },
                { text: 'font-color', isCorrect: false, order: 2 },
                { text: 'text-style', isCorrect: false, order: 3 },
              ],
            },
          },
          {
            text: 'What is the correct JavaScript syntax to print "Hello World"?',
            order: 2,
            difficulty: 2,
            answers: {
              create: [
                { text: 'console.log("Hello World")', isCorrect: true, order: 0 },
                { text: 'print("Hello World")', isCorrect: false, order: 1 },
                { text: 'echo("Hello World")', isCorrect: false, order: 2 },
                { text: 'System.out.println("Hello World")', isCorrect: false, order: 3 },
              ],
            },
          },
        ],
      },
    },
  });

  console.log('✅ Created quiz:', multipleChoiceQuiz.title);

  // Create True/False Quiz
  const trueFalseQuiz = await prisma.quiz.create({
    data: {
      topicId: topic.id,
      title: 'JavaScript Facts',
      description: 'True or False questions about JavaScript',
      mechanic: 'true_false',
      status: 'ready',
      questions: {
        create: [
          {
            text: 'JavaScript and Java are the same programming language',
            order: 0,
            difficulty: 1,
            answers: {
              create: [
                { text: 'True', isCorrect: false, order: 0 },
                { text: 'False', isCorrect: true, order: 1 },
              ],
            },
          },
          {
            text: 'JavaScript can be used for both frontend and backend development',
            order: 1,
            difficulty: 2,
            answers: {
              create: [
                { text: 'True', isCorrect: true, order: 0 },
                { text: 'False', isCorrect: false, order: 1 },
              ],
            },
          },
        ],
      },
    },
  });

  console.log('✅ Created quiz:', trueFalseQuiz.title);

  // Create Ranking Quiz
  const rankingQuiz = await prisma.quiz.create({
    data: {
      topicId: topic.id,
      title: 'Web Technologies Timeline',
      description: 'Arrange these web technologies by their release date',
      mechanic: 'ranking',
      status: 'ready',
      questions: {
        create: [
          {
            text: 'Arrange these web technologies from oldest to newest:',
            order: 0,
            difficulty: 3,
            answers: {
              create: [
                { text: 'HTML (1993)', isCorrect: true, order: 0 },
                { text: 'CSS (1996)', isCorrect: true, order: 1 },
                { text: 'JavaScript (1995)', isCorrect: true, order: 2 },
                { text: 'React (2013)', isCorrect: true, order: 3 },
              ],
            },
          },
        ],
      },
    },
  });

  console.log('✅ Created quiz:', rankingQuiz.title);

  // Create Fill in the Blank Quiz
  const fillBlankQuiz = await prisma.quiz.create({
    data: {
      topicId: topic.id,
      title: 'Complete the Code',
      description: 'Fill in the missing parts of code snippets',
      mechanic: 'fill_blank',
      status: 'ready',
      questions: {
        create: [
          {
            text: 'Complete: document.___("myId")',
            order: 0,
            difficulty: 2,
            answers: {
              create: [
                { text: 'getElementById', isCorrect: true, order: 0 },
                { text: 'querySelector', isCorrect: false, order: 1 },
                { text: 'getElement', isCorrect: false, order: 2 },
                { text: 'findById', isCorrect: false, order: 3 },
              ],
            },
          },
        ],
      },
    },
  });

  console.log('✅ Created quiz:', fillBlankQuiz.title);

  // Create adaptation params
  await prisma.adaptationParams.create({
    data: {
      difficultyWeight: 1.0,
      successRateTarget: 0.7,
      minDifficulty: 1,
      maxDifficulty: 5,
    },
  });

  console.log('✅ Created adaptation parameters');

  const totalQuizzes = await prisma.quiz.count();
  const totalQuestions = await prisma.question.count();

  console.log('\n🎉 Database seeded successfully!');
  console.log(`📊 Created: ${totalQuizzes} quizzes with ${totalQuestions} questions`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error seeding database:', e);
    await prisma.$disconnect();
    process.exit(1);
  });

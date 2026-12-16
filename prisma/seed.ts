import { PrismaClient, Role, MediaType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const articleSeeds = [
  {
    title: 'Energi Surya di Indonesia: Potensi dan Pemanfaatannya',
    slug: 'energi-surya-indonesia-demo',
    excerpt: 'Mengenal potensi energi matahari dan penerapannya untuk rumah serta fasilitas umum.',
    content:
      'Indonesia menerima sinar matahari sepanjang tahun sehingga energi surya berpotensi mendukung pasokan listrik yang lebih bersih. Panel surya dapat dipasang di atap rumah, sekolah, dan gedung publik. Pemanfaatannya membantu mengurangi ketergantungan pada bahan bakar fosil, terutama bila didukung perencanaan lokasi, perawatan, dan edukasi pengguna yang baik.',
  },
  {
    title: 'Cara Sederhana Menghemat Energi di Rumah',
    slug: 'cara-menghemat-energi-rumah-demo',
    excerpt: 'Kebiasaan kecil yang membantu mengurangi konsumsi listrik sehari-hari.',
    content:
      'Penghematan energi bisa dimulai dengan mematikan lampu dan perangkat saat tidak digunakan, memilih lampu LED, memanfaatkan cahaya alami, serta mengatur pendingin ruangan secara bijak. Memeriksa label efisiensi peralatan sebelum membeli juga membantu mengurangi pemakaian listrik dalam jangka panjang.',
  },
  {
    title: 'Mengenal Energi Angin sebagai Energi Terbarukan',
    slug: 'mengenal-energi-angin-demo',
    excerpt: 'Bagaimana angin dapat diubah menjadi listrik dan apa saja pertimbangannya.',
    content:
      'Turbin angin mengubah energi gerak udara menjadi energi listrik. Pembangkit ini paling sesuai di lokasi dengan kecepatan angin yang cukup dan konsisten. Perencanaan juga perlu memperhatikan kondisi lingkungan, kebutuhan jaringan, dan keterlibatan masyarakat setempat.',
  },
];

const quizSeeds = [
  {
    title: 'Kuis Energi Terbarukan',
    description: 'Latihan singkat tentang sumber energi yang dapat diperbarui.',
    questions: [
      {
        questionText: 'Sumber energi apa yang dimanfaatkan panel surya?',
        options: ['Cahaya matahari', 'Gelombang suara', 'Batu bara', 'Gas alam'],
        correct: 0,
      },
      {
        questionText: 'Perangkat yang mengubah energi angin menjadi listrik disebut ...',
        options: ['Turbin angin', 'Transformator panas', 'Baterai surya', 'Kolektor air'],
        correct: 0,
      },
      {
        questionText: 'Manakah contoh sumber energi terbarukan?',
        options: ['Minyak bumi', 'Batu bara', 'Panas bumi', 'Bensin'],
        correct: 2,
      },
    ],
  },
  {
    title: 'Kuis Hemat Energi di Rumah',
    description: 'Uji kebiasaan dan pengetahuan dasar tentang efisiensi energi.',
    questions: [
      {
        questionText: 'Apa tindakan yang paling tepat saat ruangan kosong?',
        options: ['Mematikan lampu', 'Menyalakan semua perangkat', 'Membuka kulkas', 'Membiarkan TV menyala'],
        correct: 0,
      },
      {
        questionText: 'Lampu LED umumnya dipilih karena ...',
        options: ['Lebih hemat energi', 'Selalu lebih panas', 'Membutuhkan bahan bakar', 'Tidak menghasilkan cahaya'],
        correct: 0,
      },
      {
        questionText: 'Kebiasaan apa yang membantu mengurangi pemakaian listrik?',
        options: ['Mencabut charger yang tidak dipakai', 'Membiarkan komputer menyala semalaman', 'Membuka kulkas terlalu lama', 'Menyalakan lampu pada siang hari'],
        correct: 0,
      },
    ],
  },
];

const forumSeeds = [
  {
    title: 'Tanya Jawab Energi Surya',
    slug: 'tanya-jawab-energi-surya-demo',
    description: 'Berbagi pertanyaan dan pengalaman memasang atau menggunakan panel surya.',
    posts: [
      {
        content: 'Apa yang perlu diperhatikan sebelum memasang panel surya di atap rumah?',
        reply: 'Periksa paparan matahari, kondisi atap, kebutuhan listrik harian, serta konsultasikan kapasitas sistem dengan pemasang tepercaya.',
      },
      {
        content: 'Apakah panel surya tetap menghasilkan listrik saat cuaca mendung?',
        reply: 'Panel tetap menghasilkan listrik, tetapi jumlahnya berkurang karena intensitas cahaya matahari lebih rendah.',
      },
    ],
  },
  {
    title: 'Kebiasaan Hemat Energi',
    slug: 'kebiasaan-hemat-energi-demo',
    description: 'Diskusi kebiasaan sederhana untuk memakai energi secara lebih bijak.',
    posts: [
      {
        content: 'Kebiasaan hemat listrik apa yang paling mudah diterapkan di sekolah?',
        reply: 'Mulai dari mematikan lampu, proyektor, dan kipas saat kelas kosong, lalu buat jadwal piket untuk mengeceknya.',
      },
    ],
  },
  {
    title: 'Energi Bersih untuk Komunitas',
    slug: 'energi-bersih-komunitas-demo',
    description: 'Gagasan dan kegiatan komunitas untuk mendukung akses energi bersih.',
    posts: [
      {
        content: 'Kegiatan edukasi energi bersih apa yang cocok untuk warga di lingkungan tempat tinggal?',
        reply: 'Demo audit energi rumah sederhana dan lokakarya membaca konsumsi listrik bisa menjadi kegiatan awal yang mudah diikuti.',
      },
    ],
  },
];

async function ensureQuiz(creatorId: string, seed: (typeof quizSeeds)[number]) {
  let quiz = await prisma.quiz.findFirst({ where: { title: seed.title, creatorId } });
  if (quiz) {
    quiz = await prisma.quiz.update({
      where: { id: quiz.id },
      data: { description: seed.description, published: true },
    });
  } else {
    quiz = await prisma.quiz.create({
      data: { title: seed.title, description: seed.description, published: true, creatorId },
    });
  }

  for (const [questionIndex, questionSeed] of seed.questions.entries()) {
    let question = await prisma.question.findFirst({
      where: { quizId: quiz.id, questionText: questionSeed.questionText },
    });
    if (question) {
      question = await prisma.question.update({
        where: { id: question.id },
        data: { order: questionIndex + 1, points: 1 },
      });
    } else {
      question = await prisma.question.create({
        data: {
          quizId: quiz.id,
          questionText: questionSeed.questionText,
          order: questionIndex + 1,
          points: 1,
        },
      });
    }

    for (const [optionIndex, optionText] of questionSeed.options.entries()) {
      const existingOption = await prisma.answerOption.findFirst({
        where: { questionId: question.id, optionText },
      });
      const optionData = {
        isCorrect: optionIndex === questionSeed.correct,
        order: optionIndex + 1,
      };
      if (existingOption) {
        await prisma.answerOption.update({ where: { id: existingOption.id }, data: optionData });
      } else {
        await prisma.answerOption.create({
          data: { questionId: question.id, optionText, ...optionData },
        });
      }
    }
  }
  return quiz;
}

async function main() {
  const adminPass = await bcrypt.hash('admin123', 10);
  const userPass = await bcrypt.hash('user123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@sdg7learn.local' },
    update: {},
    create: {
      name: 'Admin SDG7Learn',
      email: 'admin@sdg7learn.local',
      password: adminPass,
      role: Role.ADMIN,
    },
  });
  const user = await prisma.user.upsert({
    where: { email: 'mahasiswa@sdg7learn.local' },
    update: {},
    create: {
      name: 'Mahasiswa Demo',
      email: 'mahasiswa@sdg7learn.local',
      password: userPass,
      role: Role.USER,
    },
  });

  const uploadedImage = await prisma.media.findFirst({
    where: { type: MediaType.IMAGE, url: { contains: '/storage/v1/object/public/' } },
    select: { url: true },
    orderBy: { createdAt: 'desc' },
  });
  if (!uploadedImage) {
    throw new Error('Upload satu gambar melalui admin sebelum menjalankan seed media.');
  }

  const articleSeedsWithExisting = [
    {
      title: 'Mengenal Energi Bersih dan Terjangkau',
      slug: 'mengenal-energi-bersih',
      excerpt: 'Pengantar singkat tentang SDG 7.',
      content: 'Energi bersih dan terjangkau adalah tujuan ke-7 SDGs. Akses energi yang andal, berkelanjutan, dan terjangkau mendukung kualitas hidup serta perkembangan masyarakat.',
    },
    ...articleSeeds,
  ];
  const articles = [];
  for (const seed of articleSeedsWithExisting) {
    const article = await prisma.article.upsert({
      where: { slug: seed.slug },
      update: seed.slug === 'mengenal-energi-bersih' ? {} : { ...seed, published: true },
      create: { ...seed, published: true, authorId: admin.id },
    });
    articles.push(article);
  }

  const mediaSeeds = [
    { articleIndex: 0, title: 'Contoh gambar energi bersih', type: MediaType.IMAGE },
    { articleIndex: 1, title: 'Ilustrasi energi surya', type: MediaType.IMAGE },
    { articleIndex: 2, title: 'Ilustrasi hemat energi', type: MediaType.IMAGE },
    { articleIndex: 3, title: 'Ilustrasi energi angin', type: MediaType.IMAGE },
  ];
  for (const seed of mediaSeeds) {
    const articleId = articles[seed.articleIndex].id;
    await prisma.media.upsert({
      where: { id: `demo-media-${seed.articleIndex + 1}` },
      update: { type: seed.type, title: seed.title, url: uploadedImage.url, articleId },
      create: { id: `demo-media-${seed.articleIndex + 1}`, type: seed.type, title: seed.title, url: uploadedImage.url, articleId },
    });
  }

  for (const seed of forumSeeds) {
    const forum = await prisma.forum.upsert({
      where: { slug: seed.slug },
      update: { title: seed.title, description: seed.description },
      create: { title: seed.title, slug: seed.slug, description: seed.description },
    });
    for (const postSeed of seed.posts) {
      let post = await prisma.forumPost.findFirst({
        where: { forumId: forum.id, authorId: user.id, content: postSeed.content },
      });
      if (!post) {
        post = await prisma.forumPost.create({
          data: { forumId: forum.id, authorId: user.id, content: postSeed.content },
        });
      }
      const existingReply = await prisma.forumReply.findFirst({
        where: { postId: post.id, authorId: admin.id, content: postSeed.reply },
      });
      if (!existingReply) {
        await prisma.forumReply.create({
          data: { postId: post.id, authorId: admin.id, content: postSeed.reply },
        });
      }
    }
  }

  const quizSeedsWithExisting = [
    {
      title: 'Kuis Dasar Energi Bersih',
      description: 'Uji pemahamanmu tentang energi bersih dan SDG 7.',
      questions: [
        { questionText: 'Apa kepanjangan dari SDG?', options: ['Sustainable Development Goals', 'Simple Data Graph', 'System Digital Gateway', 'Software Design Guide'], correct: 0 },
        { questionText: 'SDG nomor berapa yang membahas energi bersih?', options: ['SDG 5', 'SDG 6', 'SDG 7', 'SDG 8'], correct: 2 },
      ],
    },
    ...quizSeeds,
  ];
  const quizzes = [];
  for (const seed of quizSeedsWithExisting) quizzes.push(await ensureQuiz(admin.id, seed));

  const [articleCount, forumCount, mediaCount, quizCount] = await Promise.all([
    prisma.article.count(),
    prisma.forum.count(),
    prisma.media.count(),
    prisma.quiz.count(),
  ]);
  console.log(
    `Seed selesai. Ditangani secara idempotent: ${articles.length} artikel, ${forumSeeds.length} forum, ${mediaSeeds.length} media, ${quizzes.length} kuis. Total DB: artikel=${articleCount}, forum=${forumCount}, media=${mediaCount}, kuis=${quizCount}.`,
  );
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { Prisma, Question, AnswerOption } from '@prisma/client';
import { prisma } from '../../../lib/prisma';
import { AppError } from '../../../utils/AppError';
import { getCache, setCache, delCache } from '../../../utils/redis';
import type {
  CreateQuizPayload,
  SubmitQuizAttemptPayload,
  UpdateQuizPayload,
} from '../quiz';

const QUIZ_LIST_TTL = 60;

type QuestionWithOptions = Question & { options: AnswerOption[] };

export class QuizService {
  private async createQuestions(
    tx: Prisma.TransactionClient,
    quizId: string,
    questions: CreateQuizPayload['questions']
  ) {
    for (const q of questions) {
      const question = await tx.question.create({
        data: {
          quizId,
          questionText: q.questionText,
          order: q.order,
          points: q.points,
        },
      });
      await tx.answerOption.createMany({
        data: q.options.map((o) => ({
          questionId: question.id,
          optionText: o.optionText,
          isCorrect: o.isCorrect,
          order: o.order,
        })),
      });
    }
  }

  async create(creatorId: string, payload: CreateQuizPayload) {
    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const quiz = await tx.quiz.create({
        data: {
          title: payload.title,
          description: payload.description,
          published: payload.published ?? false,
          creatorId,
        },
      });

      await this.createQuestions(tx, quiz.id, payload.questions);
      await delCache('quizzes:list').catch(() => {});
      return quiz;
    });
  }

  async update(id: string, payload: UpdateQuizPayload) {
    const exists = await prisma.quiz.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) throw new AppError(404, 'Quiz not found');

    const { questions, ...meta } = payload;

    const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      if (questions) {
        await tx.question.deleteMany({ where: { quizId: id } });
        await this.createQuestions(tx, id, questions);
      }

      return tx.quiz.update({
        where: { id },
        data: meta,
        select: { id: true, title: true, published: true, updatedAt: true },
      });
    });
    await delCache('quizzes:list').catch(() => {});
    return updated;
  }

  async remove(id: string) {
    const exists = await prisma.quiz.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) throw new AppError(404, 'Quiz not found');
    await prisma.quiz.delete({ where: { id } });
    await delCache('quizzes:list').catch(() => {});
  }

  async list() {
    const cached = await getCache<object[]>('quizzes:list').catch(() => null);
    if (cached) return cached;

    const quizzes = await prisma.quiz.findMany({
      where: { published: true },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        createdAt: true,
        _count: { select: { questions: true, attempts: true } },
      },
    });
    await setCache('quizzes:list', quizzes, QUIZ_LIST_TTL).catch(() => {});
    return quizzes;
  }

  async listAllForAdmin() {
    return prisma.quiz.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        published: true,
        createdAt: true,
        _count: { select: { questions: true, attempts: true } },
      },
    });
  }

  async getById(id: string, forAdmin = false) {
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { order: 'asc' },
          include: {
            options: {
              orderBy: { order: 'asc' },
              select: forAdmin
                ? { id: true, optionText: true, order: true, isCorrect: true }
                : { id: true, optionText: true, order: true },
            },
          },
        },
      },
    });
    if (!quiz) throw new AppError(404, 'Quiz not found');
    if (!forAdmin && !quiz.published) throw new AppError(404, 'Quiz not found');
    return quiz;
  }

  async submitAttempt(userId: string, quizId: string, payload: SubmitQuizAttemptPayload) {
    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: { questions: { include: { options: true } } },
    });
    if (!quiz || !quiz.published) throw new AppError(404, 'Quiz not found');

    const questionMap = new Map<string, QuestionWithOptions>();
    for (const q of quiz.questions) {
      questionMap.set(q.id, q);
    }

    let score = 0;
    let totalPoints = 0;

    for (const q of quiz.questions) totalPoints += q.points;

    const normalized: Array<{
      questionId: string;
      answerOptionId: string;
      isCorrect: boolean;
    }> = [];

    const questionIds = new Set<string>();
    for (const ans of payload.answers) {
      if (questionIds.has(ans.questionId)) {
        throw new AppError(400, `Duplicate answer for question ${ans.questionId}`);
      }
      questionIds.add(ans.questionId);

      const question = questionMap.get(ans.questionId);
      if (!question) throw new AppError(400, `Question ${ans.questionId} not found in quiz`);

      const option = question.options.find((o) => o.id === ans.answerOptionId);
      if (!option) throw new AppError(400, `Option ${ans.answerOptionId} not valid for question`);

      if (option.isCorrect) score += question.points;
      normalized.push({
        questionId: ans.questionId,
        answerOptionId: ans.answerOptionId,
        isCorrect: option.isCorrect,
      });
    }

    const attempt = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const created = await tx.quizAttempt.create({
        data: {
          quizId,
          userId,
          score,
          totalPoints,
          completedAt: new Date(),
        },
      });

      await tx.userAnswer.createMany({
        data: normalized.map((n) => ({
          attemptId: created.id,
          questionId: n.questionId,
          answerOptionId: n.answerOptionId,
          isCorrect: n.isCorrect,
        })),
      });

      return created;
    });

    return {
      attemptId: attempt.id,
      score,
      totalPoints,
      percentage: totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0,
    };
  }

  async listAttemptsByUser(userId: string) {
    return prisma.quizAttempt.findMany({
      where: { userId },
      orderBy: { startedAt: 'desc' },
      include: { quiz: { select: { id: true, title: true } } },
    });
  }
}

export const quizService = new QuizService();

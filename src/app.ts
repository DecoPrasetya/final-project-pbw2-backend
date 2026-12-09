import express from 'express';
import { parser } from './middleware/parser';
import { security } from './middleware/security';
import { globalLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';

import authRouter from './modules/auth/router/auth.router';
import userRouter from './modules/user/router/user.router';
import articleRouter from './modules/article/router/article.router';
import mediaRouter from './modules/media/router/media.router';
import quizRouter from './modules/quiz/router/quiz.router';
import forumRouter from './modules/forum/router/forum.router';

const app = express();

// Vercel sits in front of the Express function and forwards the client IP.
app.set('trust proxy', 1);
console.info('[DEPLOY-DIAG] proxy-config-v1', { trustProxy: 1 });

app.use(security);
app.use(parser);
app.use(globalLimiter);

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Welcome to the SDG7 Learn Backend' });
});

app.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

app.use('/auth', authRouter);
app.use(['/user', '/users'], userRouter);
app.use('/articles', articleRouter);
app.use('/media', mediaRouter);
app.use('/quizzes', quizRouter);
app.use(['/forum', '/forums'], forumRouter);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint not found' });
});

app.use(errorHandler);

export default app;

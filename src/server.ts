import app from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log('✅ Connected to PostgreSQL via Prisma');
    console.info('[DEPLOY-DIAG] runtime-config-v1', {
      commit: process.env.VERCEL_GIT_COMMIT_SHA ?? 'local',
      nodeEnv: env.NODE_ENV,
      mailHost: env.MAIL_HOST,
      mailPort: env.MAIL_PORT,
      mailFrom: env.MAIL_FROM,
      trustProxy: 1,
    });

    app.listen(env.PORT, () => {
      console.log(`🚀 SDG7Learn API listening on http://localhost:${env.PORT}`);
      console.log(`   NODE_ENV = ${env.NODE_ENV}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();
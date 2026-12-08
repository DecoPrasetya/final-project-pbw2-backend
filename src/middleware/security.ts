import helmet from 'helmet';
import cors from 'cors';
import { env } from '../config/env';

export const security = [
  helmet(),
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }),
];
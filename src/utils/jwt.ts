import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './AppError';

export type JwtPayload = {
  sub: string;
  role: 'USER' | 'ADMIN';
};

export class JwtService {
  private readonly privateKey: string;
  private readonly publicKey: string;

  constructor() {
    this.privateKey = env.JWT_PRIVATE_KEY.replace(/\\n/g, '\n');
    this.publicKey = env.JWT_PUBLIC_KEY.replace(/\\n/g, '\n');
  }

  sign(payload: JwtPayload): string {
    const options: SignOptions = {
      algorithm: 'ES256',
      expiresIn: env.JWT_EXPIRES_IN as any,
    };
    return jwt.sign(payload, this.privateKey, options);
  }

  verify(token: string): JwtPayload {
    try {
      return jwt.verify(token, this.publicKey, { algorithms: ['ES256'] }) as JwtPayload;
    } catch {
      throw new AppError(401, 'Invalid or expired token');
    }
  }
}

export const jwtService = new JwtService();

import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { prisma } from '../../../lib/prisma';
import { AppError } from '../../../utils/AppError';
import { jwtService } from '../../../utils/jwt';
import { sendVerificationEmail } from '../../../utils/mailer';
import type { LoginParamsPayload, RegisterParamsPayload } from '../auth';

const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function hashVerificationToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function createVerificationToken() {
  const token = randomBytes(32).toString('hex');
  return { token, tokenHash: hashVerificationToken(token) };
}

export class AuthService {
  async register(payload: RegisterParamsPayload) {
    const existing = await prisma.user.findUnique({ where: { email: payload.email } });
    if (existing) throw new AppError(409, 'Email already registered');

    const hashedPassword = await bcrypt.hash(payload.password, 10);
    const { token, tokenHash } = createVerificationToken();
    const user = await prisma.user.create({
      data: {
        name: payload.name,
        email: payload.email,
        password: hashedPassword,
        role: 'USER',
        emailVerified: false,
        verificationTokenHash: tokenHash,
        verificationTokenExpiresAt: new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS),
      },
      select: { id: true, name: true, email: true },
    });

    try {
      await sendVerificationEmail(user.email, user.name, token);
    } catch (error) {
      const mailError = error as NodeJS.ErrnoException;
      console.error('[AUTH-EMAIL-DELIVERY-FAILED]', {
        code: mailError.code ?? 'UNKNOWN',
        message: mailError.message,
      });
      throw new AppError(502, 'Akun sudah dibuat, tetapi email verifikasi belum terkirim. Silakan kirim ulang email aktivasi.');
    }
    return { email: user.email, message: 'Pendaftaran berhasil. Periksa email untuk mengaktifkan akun.' };
  }

  async verifyEmail(token: string) {
    const tokenHash = hashVerificationToken(token);
    const user = await prisma.user.findFirst({
      where: {
        verificationTokenHash: tokenHash,
        verificationTokenExpiresAt: { gt: new Date() },
        emailVerified: false,
      },
      select: { id: true },
    });
    if (!user) throw new AppError(400, 'Tautan verifikasi tidak valid atau sudah kedaluwarsa.');

    const result = await prisma.user.updateMany({
      where: { id: user.id, verificationTokenHash: tokenHash, emailVerified: false },
      data: {
        emailVerified: true,
        verificationTokenHash: null,
        verificationTokenExpiresAt: null,
      },
    });
    if (result.count !== 1) throw new AppError(400, 'Tautan verifikasi tidak valid atau sudah digunakan.');

    return { message: 'Email berhasil diverifikasi. Akun Anda sudah aktif.' };
  }

  async resendVerification(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.emailVerified) {
      return { message: 'Jika akun belum aktif, tautan verifikasi akan dikirim ke email tersebut.' };
    }

    const { token, tokenHash } = createVerificationToken();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        verificationTokenHash: tokenHash,
        verificationTokenExpiresAt: new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS),
      },
    });
    await sendVerificationEmail(user.email, user.name, token);
    return { message: 'Jika akun belum aktif, tautan verifikasi akan dikirim ke email tersebut.' };
  }

  async login(payload: LoginParamsPayload) {
    const user = await prisma.user.findUnique({ where: { email: payload.email } });
    if (!user) throw new AppError(401, 'Invalid credentials');

    const valid = await bcrypt.compare(payload.password, user.password);
    if (!valid) throw new AppError(401, 'Invalid credentials');
    if (!user.emailVerified) {
      throw new AppError(403, 'Akun belum aktif. Verifikasi email terlebih dahulu sebelum login.');
    }

    const token = jwtService.sign({ sub: user.id, role: user.role as 'USER' | 'ADMIN' });
    return {
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      token,
    };
  }

  async me(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, avatar: true, createdAt: true },
    });
    if (!user) throw new AppError(404, 'User not found');
    return user;
  }
}

export const authService = new AuthService();

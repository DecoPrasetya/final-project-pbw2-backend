import { NextFunction, Request, Response } from 'express';
import { userService } from '../service/user.service';
import { UpdateProfileParamsSchema } from '../user';
import { AppError } from '../../../utils/AppError';
import { uploadPublicImage, deletePublicImageByUrl, isManagedPublicImageUrl } from '../../../utils/supabaseStorage';

export class UserController {
  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await userService.getProfile(req.user!.sub);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = UpdateProfileParamsSchema.parse(req.body);
      if (payload.avatar && !isManagedPublicImageUrl(payload.avatar)) {
        throw new AppError(400, 'Foto profil harus diunggah melalui form.');
      }
      const previous = payload.avatar !== undefined ? await userService.getProfile(req.user!.sub) : null;
      const data = await userService.updateProfile(req.user!.sub, payload);
      if (previous?.avatar && previous.avatar !== data.avatar) {
        await deletePublicImageByUrl(previous.avatar).catch((cleanupError) => console.error('[USER][AVATAR_CLEANUP_FAILED]', cleanupError));
      }
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async uploadAvatar(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw new AppError(400, 'Pilih file gambar terlebih dahulu.');
      const previous = await userService.getProfile(req.user!.sub);
      const uploaded = await uploadPublicImage(req.file, 'avatars', req.user!.sub);
      const data = await userService.updateProfile(req.user!.sub, { avatar: uploaded.url });
      if (previous.avatar) await deletePublicImageByUrl(previous.avatar).catch((error) => console.error('[USER][AVATAR_CLEANUP_FAILED]', error));
      res.status(201).json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listUsers(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await userService.listUsers();
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}

export const userController = new UserController();

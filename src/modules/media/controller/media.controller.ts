import { NextFunction, Request, Response } from 'express';
import { mediaService } from '../service/media.service';
import { CreateMediaParamsSchema, UpdateMediaParamsSchema } from '../media';
import { AppError } from '../../../utils/AppError';
import { uploadPublicImage } from '../../../utils/supabaseStorage';

export class MediaController {
  async uploadImage(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw new AppError(400, 'Pilih file gambar terlebih dahulu.');
      const folder = req.body.folder || 'media';
      if (folder !== 'articles' && folder !== 'media') throw new AppError(400, 'Folder upload tidak valid.');
      const data = await uploadPublicImage(req.file, folder, req.user!.sub);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = CreateMediaParamsSchema.parse(req.body);
      const data = await mediaService.create(payload);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = UpdateMediaParamsSchema.parse(req.body);
      const data = await mediaService.update(req.params.id, payload);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listByArticle(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await mediaService.listByArticle(req.params.articleId);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await mediaService.remove(req.params.id);
      res.json({ success: true, message: 'Media deleted' });
    } catch (error) {
      next(error);
    }
  }
}

export const mediaController = new MediaController();
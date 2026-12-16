import { Router } from 'express';
import { mediaController } from '../controller/media.controller';
import { authenticate, requireRole } from '../../../middleware/auth';
import { imageUpload } from '../../../middleware/imageUpload';

const router = Router();

router.get('/article/:articleId', mediaController.listByArticle.bind(mediaController));
router.post('/upload', authenticate, requireRole('ADMIN'), imageUpload.single('file'), mediaController.uploadImage.bind(mediaController));
router.post('/', authenticate, requireRole('ADMIN'), mediaController.create.bind(mediaController));
router.patch('/:id', authenticate, requireRole('ADMIN'), mediaController.update.bind(mediaController));
router.delete('/:id', authenticate, requireRole('ADMIN'), mediaController.remove.bind(mediaController));

export default router;

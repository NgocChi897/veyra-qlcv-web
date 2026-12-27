import { Router } from 'express';
import multer from 'multer';
import { authJwt } from '../../middlewares/authJwt';
import { AppError } from '../../utils/apiResponse';
import {
  getNotificationsController,
  markAllReadController,
  markReadController,
  uploadFileController
} from './notifications.controller';

const ALLOWED_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/x-zip-compressed',
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
  'video/webm'
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const baseMime = file.mimetype.split(';')[0].trim().toLowerCase();
    if (ALLOWED_MIME.has(baseMime)) {
      cb(null, true);
    } else {
      cb(
        new AppError(
          'Định dạng tệp không được hỗ trợ (nhận ảnh, âm thanh, PDF, Word, Excel, ZIP, CSV, TXT)',
          400,
          'INVALID_FILE_TYPE'
        )
      );
    }
  }
});

export const notificationsRouter = Router();

notificationsRouter.use(authJwt);
notificationsRouter.get('/', getNotificationsController);
notificationsRouter.patch('/read-all', markAllReadController);
notificationsRouter.patch('/:id/read', markReadController);
notificationsRouter.post('/uploads', upload.single('file'), uploadFileController);

export const uploadsRouter = Router();
uploadsRouter.use(authJwt);
uploadsRouter.post('/', upload.single('file'), uploadFileController);

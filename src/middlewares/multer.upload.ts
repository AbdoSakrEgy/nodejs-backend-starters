import multer from 'multer';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { FileInterceptor } from '@nestjs/platform-express';
import { env } from '../config/env';
import { BadRequestError } from '../shared/utils/error/app.error';
import { FileType, StoreInEnum, type MulterUploadOptions } from '../shared/types/multer.upload.types';

export function uploadOptions({ sendedFileType = FileType.image, storeIn = StoreInEnum.DISK }: MulterUploadOptions = {}): MulterOptions {
  return {
    storage: storeIn === StoreInEnum.MEMORY ? multer.memoryStorage() : multer.diskStorage({}),
    limits: { fileSize: env.MULTER_MAX_FILE_SIZE_MB * 1024 * 1024 },
    fileFilter: (_request, file, done) => {
      if (!sendedFileType.includes(file.mimetype)) return done(new BadRequestError('Unsupported file type'), false);
      done(null, true);
    },
  };
}


export const UploadFileInterceptor = (field: string, options?: MulterUploadOptions) =>
  FileInterceptor(field, uploadOptions(options));

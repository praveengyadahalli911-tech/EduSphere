import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ContentService {
  private readonly uploadDir: string;

  constructor(private readonly configService: ConfigService) {
    this.uploadDir = this.configService.get('app.upload.dir') || './uploads';
    this.ensureUploadDir();
  }

  private ensureUploadDir() {
    const dirs = ['', 'videos', 'documents', 'images', 'assignments', 'certificates'];
    dirs.forEach((dir) => {
      const fullPath = path.join(this.uploadDir, dir);
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
      }
    });
  }

  async uploadFile(
    file: Express.Multer.File,
    category: 'videos' | 'documents' | 'images' | 'assignments' | 'certificates' = 'documents',
  ) {
    if (!file) throw new BadRequestException('No file provided');

    const maxSize = this.configService.get('app.upload.maxFileSize') || 52428800;
    if (file.size > maxSize) {
      throw new BadRequestException(
        `File size exceeds maximum allowed (${Math.round(maxSize / 1024 / 1024)}MB)`,
      );
    }

    const ext = path.extname(file.originalname);
    const filename = `${uuidv4()}${ext}`;
    const filepath = path.join(this.uploadDir, category, filename);

    fs.writeFileSync(filepath, file.buffer);

    return {
      filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      url: `/uploads/${category}/${filename}`,
      category,
    };
  }

  async uploadMultiple(
    files: Express.Multer.File[],
    category: 'videos' | 'documents' | 'images' | 'assignments' = 'documents',
  ) {
    return Promise.all(files.map((file) => this.uploadFile(file, category)));
  }

  async deleteFile(fileUrl: string) {
    const filepath = path.join(process.cwd(), fileUrl);
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
      return { deleted: true };
    }
    return { deleted: false, message: 'File not found' };
  }

  getFileStream(fileUrl: string) {
    const filepath = path.join(process.cwd(), fileUrl);
    if (!fs.existsSync(filepath)) {
      throw new BadRequestException('File not found');
    }
    return fs.createReadStream(filepath);
  }

  async getStorageStats() {
    const categories = ['videos', 'documents', 'images', 'assignments', 'certificates'];
    const stats: Record<string, { files: number; sizeBytes: number }> = {};

    for (const category of categories) {
      const dir = path.join(this.uploadDir, category);
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir);
        let totalSize = 0;
        files.forEach((file) => {
          const filePath = path.join(dir, file);
          const fileStat = fs.statSync(filePath);
          totalSize += fileStat.size;
        });
        stats[category] = { files: files.length, sizeBytes: totalSize };
      } else {
        stats[category] = { files: 0, sizeBytes: 0 };
      }
    }

    return stats;
  }
}

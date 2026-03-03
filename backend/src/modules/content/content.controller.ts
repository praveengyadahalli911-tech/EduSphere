import {
  Controller,
  Post,
  Delete,
  Get,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  Query,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../../database/entities';
import { ContentService } from './content.service';
import { memoryStorage } from 'multer';

@ApiTags('Content')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Post('upload')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a single file' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        category: { type: 'string', enum: ['videos', 'documents', 'images', 'assignments'] },
      },
    },
  })
  uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Query('category') category?: 'videos' | 'documents' | 'images' | 'assignments',
  ) {
    return this.contentService.uploadFile(file, category || 'documents');
  }

  @Post('upload/multiple')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @UseInterceptors(FilesInterceptor('files', 10, { storage: memoryStorage() }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload multiple files (max 10)' })
  uploadMultiple(
    @UploadedFiles() files: Express.Multer.File[],
    @Query('category') category?: 'videos' | 'documents' | 'images' | 'assignments',
  ) {
    return this.contentService.uploadMultiple(files, category || 'documents');
  }

  @Delete(':fileUrl')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Delete a file' })
  deleteFile(@Param('fileUrl') fileUrl: string) {
    return this.contentService.deleteFile(decodeURIComponent(fileUrl));
  }

  @Get('storage-stats')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get storage usage statistics' })
  getStorageStats() {
    return this.contentService.getStorageStats();
  }
}

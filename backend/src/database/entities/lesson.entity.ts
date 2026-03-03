import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Module } from './module.entity';

export enum ContentType {
  VIDEO = 'video',
  DOCUMENT = 'document',
  PDF = 'pdf',
  PRESENTATION = 'presentation',
  QUIZ = 'quiz',
  ASSIGNMENT = 'assignment',
  INTERACTIVE = 'interactive',
  EMBED = 'embed',
  TEXT = 'text',
  SCORM = 'scorm',
  LIVE_SESSION = 'live_session',
}

@Entity('lessons')
export class Lesson {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  moduleId: string;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: ContentType,
    default: ContentType.TEXT,
  })
  contentType: ContentType;

  @Column({ type: 'text', nullable: true })
  contentUrl: string; // video URL, document URL, etc.

  @Column({ type: 'text', nullable: true })
  contentBody: string; // for text/HTML content

  @Column({ type: 'text', nullable: true })
  embedCode: string; // for iframe/embed content

  @Column({ type: 'int', default: 0 })
  orderIndex: number;

  @Column({ type: 'int', default: 0 })
  durationMinutes: number;

  @Column({ default: true })
  isPublished: boolean;

  @Column({ default: false })
  isFreePreview: boolean;

  @Column({ default: false })
  isRequired: boolean;

  @Column({ type: 'jsonb', nullable: true })
  attachments: Array<{
    name: string;
    url: string;
    type: string;
    size: number;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    videoProvider?: string; // youtube, vimeo, custom
    videoQuality?: string[];
    subtitles?: Array<{ language: string; url: string }>;
    downloadable?: boolean;
    passingScore?: number;
    maxAttempts?: number;
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Module, (module) => module.lessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'moduleId' })
  module: Module;
}

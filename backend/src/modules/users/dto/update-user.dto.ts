import { PartialType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';
import { IsOptional, IsBoolean, IsObject } from 'class-validator';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  avatarUrl?: string;

  @IsOptional()
  bio?: string;

  @IsOptional()
  @IsObject()
  profile?: Record<string, any>;

  @IsOptional()
  @IsObject()
  preferences?: Record<string, any>;
}

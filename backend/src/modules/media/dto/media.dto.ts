import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMediaDto {
  @ApiProperty({ example: 'unit-123' })
  @IsString()
  unit_id!: string;

  @ApiProperty({ example: 'iphone-15-pro-front.jpg' })
  @IsString()
  @MaxLength(255)
  file_name!: string;

  @ApiPropertyOptional({ example: 'iPhone 15 Pro - Front view' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  alt_text?: string;
}

export class PresignedUploadRequestDto {
  @ApiProperty({ example: 'unit-123' })
  @IsString()
  unit_id!: string;

  @ApiProperty({ example: 'iphone-15-pro.jpg' })
  @IsString()
  @MaxLength(255)
  file_name!: string;

  @ApiProperty({ example: 'image/jpeg' })
  @IsString()
  content_type!: string;

  @ApiPropertyOptional({ example: 2048000, description: 'File size in bytes' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  file_size?: number;
}

export class MediaQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 20;

  @ApiPropertyOptional({ description: 'Filter by unit ID' })
  @IsOptional()
  @IsString()
  unit_id?: string;

  get skip(): number {
    return (this.page - 1) * this.limit;
  }
}

export interface PresignedUploadResponse {
  upload_url: string;
  media_id: string;
  public_url: string;
  expires_in: number;
}

export interface MediaResponseDto {
  id: string;
  unit_id: string | null;
  bucket: string;
  key: string;
  file_name: string;
  mime_type: string;
  size_bytes: string;
  width: number | null;
  height: number | null;
  alt_text: string | null;
  uploaded_by: string | null;
  created_at: Date;
  public_url: string;
}

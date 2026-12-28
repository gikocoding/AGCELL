import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import type { AuthUser } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';
import { paginated } from '../../common/dto/pagination-query.dto';
import {
  CreateMediaDto,
  PresignedUploadRequestDto,
  MediaQueryDto,
  type PresignedUploadResponse,
} from './dto/media.dto';

@Injectable()
export class MediaService {
  private readonly R2_PUBLIC_URL = process.env.R2_PUBLIC_URL || '';
  private readonly R2_BUCKET = process.env.R2_BUCKET || 'agcell-media';
  private readonly PRESIGNED_URL_EXPIRY = 3600;

  constructor(private readonly prisma: PrismaService) {}

  async getPresignedUploadUrl(
    dto: PresignedUploadRequestDto,
    user: AuthUser,
  ): Promise<PresignedUploadResponse> {
    const unit = await this.prisma.phoneUnit.findUnique({
      where: { id: dto.unit_id },
    });

    if (!unit || unit.is_deleted) {
      throw new NotFoundException('Unit tidak ditemukan.');
    }

    const timestamp = Date.now();
    const sanitizedFileName = dto.file_name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectKey = `units/${dto.unit_id}/${timestamp}-${sanitizedFileName}`;

    const media = await this.prisma.media.create({
      data: {
        unit_id: dto.unit_id,
        bucket: this.R2_BUCKET,
        object_key: objectKey,
        original_name: dto.file_name,
        mime_type: dto.content_type,
        size_bytes: BigInt(dto.file_size || 0),
        uploaded_by: user.id,
      },
    });

    const uploadUrl = `${this.R2_PUBLIC_URL}/${objectKey}?upload=true`;
    const publicUrl = `${this.R2_PUBLIC_URL}/${objectKey}`;

    return {
      upload_url: uploadUrl,
      media_id: media.id,
      public_url: publicUrl,
      expires_in: this.PRESIGNED_URL_EXPIRY,
    };
  }

  async findAll(query: MediaQueryDto, user: AuthUser) {
    const where: any = {};

    if (query.unit_id) {
      where.unit_id = query.unit_id;
    }

    const [media, total] = await Promise.all([
      this.prisma.media.findMany({
        where,
        skip: query.skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.media.count({ where }),
    ]);

    const mapped = media.map((m) => this.toResponse(m));

    return paginated(mapped, total, query);
  }

  async findOne(id: string, user: AuthUser) {
    const media = await this.prisma.media.findUnique({
      where: { id },
    });

    if (!media) {
      throw new NotFoundException('Media tidak ditemukan.');
    }

    return this.toResponse(media);
  }

  async delete(id: string, user: AuthUser) {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Hanya Super Admin yang dapat delete media.');
    }

    const media = await this.prisma.media.findUnique({
      where: { id },
    });

    if (!media) {
      throw new NotFoundException('Media tidak ditemukan.');
    }

    await this.prisma.media.delete({ where: { id } });

    return { message: 'Media berhasil dihapus.', object_key: media.object_key };
  }

  private toResponse(media: any) {
    return {
      id: media.id,
      unit_id: media.unit_id,
      bucket: media.bucket,
      key: media.object_key,
      file_name: media.original_name,
      mime_type: media.mime_type,
      size_bytes: media.size_bytes.toString(),
      width: media.width,
      height: media.height,
      alt_text: media.alt_text,
      uploaded_by: media.uploaded_by,
      created_at: media.created_at,
      public_url: `${this.R2_PUBLIC_URL}/${media.object_key}`,
    };
  }
}

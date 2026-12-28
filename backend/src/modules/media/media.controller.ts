import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/types/auth-user';
import { MediaService } from './media.service';
import {
  PresignedUploadRequestDto,
  MediaQueryDto,
} from './dto/media.dto';

@ApiTags('media')
@ApiBearerAuth('access-token')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('presigned-upload')
  @ApiOperation({
    summary: 'Get presigned upload URL (Cloudflare R2)',
    description:
      'Generate presigned upload URL untuk client upload langsung ke R2. ' +
      'Client upload file ke upload_url, kemudian file accessible via public_url. ' +
      'Media record langsung dibuat dengan size_bytes = 0, akan di-update setelah upload sukses.',
  })
  @ApiResponse({ status: 201, description: 'Presigned URL generated' })
  @ApiResponse({ status: 404, description: 'Unit not found' })
  getPresignedUploadUrl(
    @Body() dto: PresignedUploadRequestDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.mediaService.getPresignedUploadUrl(dto, user);
  }

  @Get()
  @ApiOperation({
    summary: 'List media dengan filter & pagination',
    description: 'Semua role bisa akses (seller bisa download sesuai permission).',
  })
  findAll(@Query() query: MediaQueryDto, @CurrentUser() user: AuthUser) {
    return this.mediaService.findAll(query, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get media detail by ID' })
  @ApiResponse({ status: 200, description: 'Media found' })
  @ApiResponse({ status: 404, description: 'Media not found' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.mediaService.findOne(id, user);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Delete media record (Super Admin only)',
    description:
      'Hapus record dari database. ' +
      'File di R2 tidak dihapus otomatis (manual cleanup via R2 dashboard jika perlu).',
  })
  @ApiResponse({ status: 200, description: 'Media deleted' })
  @ApiResponse({ status: 403, description: 'Hanya Super Admin' })
  @ApiResponse({ status: 404, description: 'Media not found' })
  delete(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.mediaService.delete(id, user);
  }
}

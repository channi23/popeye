import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { FilesService } from './files.service';
import { CreateFileDto } from './create-file.dto';
import { GeneratedFileDto, LookupResult } from '@popeye/shared';

@ApiTags('files')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/runs/:rid/files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  @ApiOperation({ summary: 'Add file snapshot to a run' })
  create(@Param('rid') rid: string, @Body() dto: CreateFileDto): Promise<GeneratedFileDto> {
    return this.filesService.create(rid, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List files for a run' })
  findAll(@Param('rid') rid: string): Promise<GeneratedFileDto[]> {
    return this.filesService.findByRun(rid);
  }
}

@ApiTags('files')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/files')
export class FilesLookupController {
  constructor(private readonly filesService: FilesService) {}

  @Get('lookup')
  @ApiOperation({ summary: 'Lookup prompt for a file via embedded hash' })
  @ApiQuery({ name: 'path', description: 'Absolute file path on disk' })
  @ApiQuery({ name: 'projectId', description: 'Project UUID' })
  lookup(
    @Query('path') path?: string,
    @Query('projectId') projectId?: string,
  ): Promise<LookupResult> {
    if (!path || !projectId) {
      throw new BadRequestException('Provide ?path=<filePath>&projectId=<uuid>');
    }
    return this.filesService.lookup(projectId, path);
  }
}

import { Controller, Get, Query, UseGuards, Request, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DiffService } from './diff.service';
import { FileDiff } from '@popeye/shared';

@ApiTags('diff')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/diff')
export class DiffController {
  constructor(private readonly diffService: DiffService) {}

  @Get('runs')
  @ApiOperation({ summary: 'Diff all files across two runs' })
  @ApiQuery({ name: 'a', description: 'Run ID A' })
  @ApiQuery({ name: 'b', description: 'Run ID B' })
  diffRuns(
    @Request() req: Express.Request & { user: { id: string } },
    @Query('a') a?: string,
    @Query('b') b?: string,
  ): Promise<FileDiff[]> {
    if (!a || !b) throw new BadRequestException('Provide ?a=<runId>&b=<runId>');
    return this.diffService.diffRuns(a, b, req.user.id);
  }

  @Get('file')
  @ApiOperation({ summary: 'Diff two individual file snapshots by ID' })
  @ApiQuery({ name: 'a', description: 'File ID A' })
  @ApiQuery({ name: 'b', description: 'File ID B' })
  diffFiles(
    @Request() req: Express.Request & { user: { id: string } },
    @Query('a') a?: string,
    @Query('b') b?: string,
  ): Promise<FileDiff> {
    if (!a || !b) throw new BadRequestException('Provide ?a=<fileId>&b=<fileId>');
    return this.diffService.diffFiles(a, b, req.user.id);
  }

  @Get('prompt')
  @ApiOperation({ summary: 'Diff two prompt texts' })
  @ApiQuery({ name: 'a', description: 'Prompt ID A' })
  @ApiQuery({ name: 'b', description: 'Prompt ID B' })
  diffPrompts(
    @Request() req: Express.Request & { user: { id: string } },
    @Query('a') a?: string,
    @Query('b') b?: string,
  ): Promise<FileDiff> {
    if (!a || !b) throw new BadRequestException('Provide ?a=<promptId>&b=<promptId>');
    return this.diffService.diffPrompts(a, b, req.user.id);
  }
}

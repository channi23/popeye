import { Controller, Post, Get, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProjectsService } from '../projects/projects.service';
import { PromptsService } from './prompts.service';
import { CreatePromptDto } from './prompts.dto';
import { PromptDto } from '@popeye/shared';

@ApiTags('prompts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/projects/:pid/prompts')
export class PromptsController {
  constructor(
    private readonly promptsService: PromptsService,
    private readonly projectsService: ProjectsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create prompt, compute hash' })
  async create(
    @Request() req: Express.Request & { user: { id: string } },
    @Param('pid') pid: string,
    @Body() dto: CreatePromptDto,
  ): Promise<PromptDto> {
    await this.projectsService.getOwned(req.user.id, pid);
    return this.promptsService.create(pid, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List prompts for project' })
  async findAll(
    @Request() req: Express.Request & { user: { id: string } },
    @Param('pid') pid: string,
  ): Promise<PromptDto[]> {
    await this.projectsService.getOwned(req.user.id, pid);
    return this.promptsService.findAll(pid);
  }

  // Declared before :id so NestJS matches "hash" as a literal segment
  @Get('hash/:hash')
  @ApiOperation({ summary: 'Look up prompt by hash' })
  async findByHash(
    @Request() req: Express.Request & { user: { id: string } },
    @Param('pid') pid: string,
    @Param('hash') hash: string,
  ): Promise<PromptDto> {
    await this.projectsService.getOwned(req.user.id, pid);
    return this.promptsService.findByHash(pid, hash);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single prompt' })
  async findOne(
    @Request() req: Express.Request & { user: { id: string } },
    @Param('pid') pid: string,
    @Param('id') id: string,
  ): Promise<PromptDto> {
    await this.projectsService.getOwned(req.user.id, pid);
    return this.promptsService.findOne(pid, id);
  }
}

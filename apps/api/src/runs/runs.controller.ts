import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RunsService } from './runs.service';
import { RunDto } from '@popeye/shared';
import { Run } from './run.entity';

export class CreateRunDto {
  @ApiProperty({ example: 'v2 with error handling', required: false })
  @IsOptional()
  @IsString()
  label?: string;
}

@ApiTags('runs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/prompts/:pid/runs')
export class PromptRunsController {
  constructor(private readonly runsService: RunsService) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Create run for a prompt' })
  create(
    @Param('pid') pid: string,
    @Body() dto: CreateRunDto,
  ): Promise<RunDto> {
    return this.runsService.create(pid, dto.label);
  }

  @Get()
  @ApiOperation({ summary: 'List runs for a prompt' })
  findAll(@Param('pid') pid: string): Promise<RunDto[]> {
    return this.runsService.findByPrompt(pid);
  }
}

@ApiTags('runs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/runs')
export class RunsController {
  constructor(private readonly runsService: RunsService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Get run with files' })
  findOne(@Param('id') id: string): Promise<Run> {
    return this.runsService.findOneWithFiles(id);
  }
}

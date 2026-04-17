import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Run } from './run.entity';
import { Prompt } from '../prompts/prompt.entity';
import { RunDto } from '@popeye/shared';

@Injectable()
export class RunsService {
  constructor(
    @InjectRepository(Run)
    private readonly runRepo: Repository<Run>,
    @InjectRepository(Prompt)
    private readonly promptRepo: Repository<Prompt>,
  ) {}

  async create(promptId: string, label?: string): Promise<RunDto> {
    const prompt = await this.promptRepo.findOne({ where: { id: promptId } });
    if (!prompt) throw new NotFoundException('Prompt not found');

    const run = this.runRepo.create({ promptId, projectId: prompt.projectId, label });
    return this.toDto(await this.runRepo.save(run));
  }

  async findByPrompt(promptId: string): Promise<RunDto[]> {
    const runs = await this.runRepo.find({
      where: { promptId },
      order: { createdAt: 'DESC' },
    });
    return runs.map((r) => this.toDto(r));
  }

  async findOneWithFiles(runId: string): Promise<Run> {
    const run = await this.runRepo.findOne({
      where: { id: runId },
      relations: ['files'],
    });
    if (!run) throw new NotFoundException('Run not found');
    return run;
  }

  async findOneWithFilesAndPrompt(runId: string): Promise<Run> {
    const run = await this.runRepo.findOne({
      where: { id: runId },
      relations: ['files', 'prompt'],
    });
    if (!run) throw new NotFoundException('Run not found');
    return run;
  }

  // Used internally by DiffService
  async findOne(runId: string): Promise<Run> {
    const run = await this.runRepo.findOne({ where: { id: runId } });
    if (!run) throw new NotFoundException('Run not found');
    return run;
  }

  private toDto(r: Run): RunDto {
    return {
      id: r.id,
      promptId: r.promptId,
      projectId: r.projectId,
      label: r.label,
      createdAt: r.createdAt.toISOString(),
    };
  }
}

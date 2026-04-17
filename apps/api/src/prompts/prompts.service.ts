import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Prompt } from './prompt.entity';
import { CreatePromptDto } from './prompts.dto';
import { HashService } from '../hash/hash.service';
import { PromptDto } from '@popeye/shared';

@Injectable()
export class PromptsService {
  constructor(
    @InjectRepository(Prompt)
    private readonly promptRepo: Repository<Prompt>,
    private readonly hashService: HashService,
  ) {}

  async create(projectId: string, dto: CreatePromptDto): Promise<PromptDto> {
    const hash = this.hashService.hash(dto.text);
    const prompt = this.promptRepo.create({ ...dto, hash, projectId });
    return this.toDto(await this.promptRepo.save(prompt));
  }

  async findAll(projectId: string): Promise<PromptDto[]> {
    const prompts = await this.promptRepo.find({
      where: { projectId },
      order: { createdAt: 'DESC' },
    });
    return prompts.map((p) => this.toDto(p));
  }

  async findOne(projectId: string, id: string): Promise<PromptDto> {
    const prompt = await this.promptRepo.findOne({ where: { id, projectId } });
    if (!prompt) throw new NotFoundException('Prompt not found');
    return this.toDto(prompt);
  }

  async findByHash(projectId: string, hash: string): Promise<PromptDto> {
    const prompt = await this.promptRepo.findOne({ where: { hash, projectId } });
    if (!prompt) throw new NotFoundException(`No prompt with hash: ${hash}`);
    return this.toDto(prompt);
  }

  private toDto(p: Prompt): PromptDto {
    return {
      id: p.id,
      projectId: p.projectId,
      text: p.text,
      hash: p.hash,
      model: p.model,
      tool: p.tool,
      createdAt: p.createdAt.toISOString(),
    };
  }
}

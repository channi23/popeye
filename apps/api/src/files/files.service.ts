import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Repository } from 'typeorm';
import { Cache } from 'cache-manager';
import { readFileSync } from 'fs';
import { GeneratedFile } from './generated-file.entity';
import { CreateFileDto } from './create-file.dto';
import { GeneratedFileDto, LookupResult } from '@popeye/shared';

const HASH_RE = /promptdiff:([a-f0-9]{16})/;
const CACHE_TTL = 3600;

@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(GeneratedFile)
    private readonly fileRepo: Repository<GeneratedFile>,
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
  ) {}

  async create(runId: string, dto: CreateFileDto): Promise<GeneratedFileDto> {
    const file = this.fileRepo.create({ runId, ...dto });
    return this.toDto(await this.fileRepo.save(file));
  }

  async findByRun(runId: string): Promise<GeneratedFileDto[]> {
    const files = await this.fileRepo.find({ where: { runId }, order: { createdAt: 'ASC' } });
    return files.map((f) => this.toDto(f));
  }

  async lookup(projectId: string, filePath: string): Promise<LookupResult> {
    const cacheKey = `file:${projectId}:${filePath}`;
    const cached = await this.cache.get<LookupResult>(cacheKey);
    if (cached) return cached;

    // Read file from disk and extract hash comment
    let fileContent: string;
    try {
      fileContent = readFileSync(filePath, 'utf-8');
    } catch {
      throw new NotFoundException(`Cannot read file: ${filePath}`);
    }

    const match = fileContent.match(HASH_RE);
    if (!match) {
      throw new BadRequestException(`No promptdiff hash comment found in ${filePath}`);
    }
    const hash = match[1];

    // Query DB: GeneratedFile where promptHash = hash, join run → prompt
    const file = await this.fileRepo.findOne({
      where: { promptHash: hash },
      relations: ['run', 'run.prompt'],
      order: { createdAt: 'DESC' },
    });

    if (!file) throw new NotFoundException(`No recorded file with hash: ${hash}`);

    const result: LookupResult = {
      hash,
      promptText: file.run.prompt.text,
      model: file.run.prompt.model,
      tool: file.run.prompt.tool,
      runId: file.runId,
      recordedAt: file.createdAt.toISOString(),
    };

    await this.cache.set(cacheKey, result, CACHE_TTL);
    return result;
  }

  async findById(id: string): Promise<GeneratedFile> {
    const file = await this.fileRepo.findOne({ where: { id } });
    if (!file) throw new NotFoundException(`File not found: ${id}`);
    return file;
  }

  // Used internally by DiffService
  async findOneByRunRaw(runId: string): Promise<GeneratedFile | null> {
    return this.fileRepo.findOne({ where: { runId }, order: { createdAt: 'ASC' } });
  }

  private toDto(f: GeneratedFile): GeneratedFileDto {
    return {
      id: f.id,
      runId: f.runId,
      filePath: f.filePath,
      content: f.content,
      promptHash: f.promptHash,
      injected: f.injected,
      createdAt: f.createdAt.toISOString(),
    };
  }
}

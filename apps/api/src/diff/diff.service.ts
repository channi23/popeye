import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createPatch } from 'diff';
import { RunsService } from '../runs/runs.service';
import { FilesService } from '../files/files.service';
import { ProjectsService } from '../projects/projects.service';
import { Prompt } from '../prompts/prompt.entity';
import { GeneratedFile } from '../files/generated-file.entity';
import { FileDiff, FileDiffStatus } from '@popeye/shared';

@Injectable()
export class DiffService {
  constructor(
    private readonly runsService: RunsService,
    private readonly filesService: FilesService,
    private readonly projectsService: ProjectsService,
    @InjectRepository(Prompt)
    private readonly promptRepo: Repository<Prompt>,
  ) {}

  async diffRuns(runAId: string, runBId: string, userId: string): Promise<FileDiff[]> {
    const [runA, runB] = await Promise.all([
      this.runsService.findOneWithFilesAndPrompt(runAId),
      this.runsService.findOneWithFilesAndPrompt(runBId),
    ]);

    if (runA.projectId !== runB.projectId) {
      throw new ForbiddenException('Runs belong to different projects');
    }
    await this.projectsService.getOwned(userId, runA.projectId);

    // Collect unique filePaths across both runs
    const pathsA = new Map<string, GeneratedFile>(runA.files.map((f) => [f.filePath, f]));
    const pathsB = new Map<string, GeneratedFile>(runB.files.map((f) => [f.filePath, f]));
    const allPaths = new Set([...pathsA.keys(), ...pathsB.keys()]);

    const promptChanged = runA.prompt.hash !== runB.prompt.hash;

    const results: FileDiff[] = [];
    for (const filePath of allPaths) {
      const fileA = pathsA.get(filePath);
      const fileB = pathsB.get(filePath);

      let status: FileDiffStatus;
      if (!fileA) status = 'added';
      else if (!fileB) status = 'removed';
      else if (fileA.content === fileB.content) status = 'unchanged';
      else status = 'modified';

      const patch = createPatch(
        filePath,
        fileA?.content ?? '',
        fileB?.content ?? '',
        `run:${runAId} — prompt:${runA.prompt.hash}`,
        `run:${runBId} — prompt:${runB.prompt.hash}`,
      );

      results.push({ filePath, status, patch, promptChanged });
    }

    return results;
  }

  async diffFiles(fileIdA: string, fileIdB: string, userId: string): Promise<FileDiff> {
    const [fileA, fileB] = await Promise.all([
      this.filesService.findById(fileIdA),
      this.filesService.findById(fileIdB),
    ]);

    // Verify ownership: load run → projectId
    const runA = await this.runsService.findOne(fileA.runId);
    await this.projectsService.getOwned(userId, runA.projectId);

    const promptChanged = fileA.promptHash !== fileB.promptHash;

    let status: FileDiffStatus;
    if (fileA.content === fileB.content) status = 'unchanged';
    else status = 'modified';

    const patch = createPatch(
      fileA.filePath,
      fileA.content,
      fileB.content,
      `file:${fileIdA} — hash:${fileA.promptHash}`,
      `file:${fileIdB} — hash:${fileB.promptHash}`,
    );

    return { filePath: fileA.filePath, status, patch, promptChanged };
  }

  async diffPrompts(promptIdA: string, promptIdB: string, userId: string): Promise<FileDiff> {
    const [promptA, promptB] = await Promise.all([
      this.promptRepo.findOneOrFail({ where: { id: promptIdA } }),
      this.promptRepo.findOneOrFail({ where: { id: promptIdB } }),
    ]);

    if (promptA.projectId !== promptB.projectId) {
      throw new ForbiddenException('Prompts belong to different projects');
    }
    await this.projectsService.getOwned(userId, promptA.projectId);

    const status: FileDiffStatus = promptA.text === promptB.text ? 'unchanged' : 'modified';

    const patch = createPatch(
      `prompt:${promptIdA}`,
      promptA.text,
      promptB.text,
      `prompt:${promptIdA} — hash:${promptA.hash}`,
      `prompt:${promptIdB} — hash:${promptB.hash}`,
    );

    return {
      filePath: `prompt:${promptIdA}`,
      status,
      patch,
      promptChanged: promptA.hash !== promptB.hash,
    };
  }
}

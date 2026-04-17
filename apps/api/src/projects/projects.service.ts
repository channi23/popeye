import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from './project.entity';
import { CreateProjectDto } from './projects.dto';
import { ProjectDto } from '@popeye/shared';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepo: Repository<Project>,
  ) {}

  async create(ownerId: string, dto: CreateProjectDto): Promise<ProjectDto> {
    const project = this.projectRepo.create({ ...dto, ownerId });
    return this.toDto(await this.projectRepo.save(project));
  }

  async findAll(ownerId: string): Promise<ProjectDto[]> {
    const projects = await this.projectRepo.find({ where: { ownerId } });
    return projects.map((p) => this.toDto(p));
  }

  async getOwned(ownerId: string, projectId: string): Promise<Project> {
    const project = await this.projectRepo.findOne({ where: { id: projectId } });
    if (!project) throw new NotFoundException('Project not found');
    if (project.ownerId !== ownerId) throw new ForbiddenException();
    return project;
  }

  private toDto(p: Project): ProjectDto {
    return {
      id: p.id,
      name: p.name,
      repoPath: p.repoPath,
      createdAt: p.createdAt.toISOString(),
    };
  }
}

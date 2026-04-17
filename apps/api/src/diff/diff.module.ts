import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DiffController } from './diff.controller';
import { DiffService } from './diff.service';
import { RunsModule } from '../runs/runs.module';
import { FilesModule } from '../files/files.module';
import { ProjectsModule } from '../projects/projects.module';
import { Prompt } from '../prompts/prompt.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Prompt]),
    RunsModule,
    FilesModule,
    ProjectsModule,
  ],
  controllers: [DiffController],
  providers: [DiffService],
})
export class DiffModule {}

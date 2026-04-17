import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PromptRunsController, RunsController } from './runs.controller';
import { RunsService } from './runs.service';
import { Run } from './run.entity';
import { Prompt } from '../prompts/prompt.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Run, Prompt])],
  controllers: [PromptRunsController, RunsController],
  providers: [RunsService],
  exports: [RunsService, TypeOrmModule],
})
export class RunsModule {}

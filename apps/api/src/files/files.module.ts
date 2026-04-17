import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FilesController, FilesLookupController } from './files.controller';
import { FilesService } from './files.service';
import { GeneratedFile } from './generated-file.entity';

@Module({
  imports: [TypeOrmModule.forFeature([GeneratedFile])],
  controllers: [FilesController, FilesLookupController],
  providers: [FilesService],
  exports: [FilesService, TypeOrmModule],
})
export class FilesModule {}

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-ioredis-yet';
import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { PromptsModule } from './prompts/prompts.module';
import { RunsModule } from './runs/runs.module';
import { FilesModule } from './files/files.module';
import { DiffModule } from './diff/diff.module';
import { HashModule } from './hash/hash.module';
import { User } from './auth/auth.entity';
import { Project } from './projects/project.entity';
import { Prompt } from './prompts/prompt.entity';
import { Run } from './runs/run.entity';
import { GeneratedFile } from './files/generated-file.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>('DATABASE_URL');
        const isProduction = config.get<string>('NODE_ENV') === 'production';
        return {
          type: 'postgres' as const,
          ...(databaseUrl
            ? { url: databaseUrl }
            : {
                host: config.get<string>('DB_HOST', 'localhost'),
                port: config.get<number>('DB_PORT', 5432),
                username: config.get<string>('DB_USER', 'postgres'),
                password: config.get<string>('DB_PASSWORD', 'postgres'),
                database: config.get<string>('DB_NAME', 'popeye'),
              }),
          entities: [User, Project, Prompt, Run, GeneratedFile],
          synchronize: !isProduction,
          logging: !isProduction,
        };
      },
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => {
        const redisUrl = config.get<string>('REDIS_URL');
        let redisOptions: object;
        if (redisUrl) {
          const u = new URL(redisUrl);
          redisOptions = {
            host: u.hostname,
            port: parseInt(u.port) || 6379,
            ...(u.password ? { password: u.password } : {}),
          };
        } else {
          redisOptions = {
            host: config.get<string>('REDIS_HOST', 'localhost'),
            port: config.get<number>('REDIS_PORT', 6379),
          };
        }
        return { store: await redisStore(redisOptions), ttl: 3600 };
      },
    }),
    AuthModule,
    ProjectsModule,
    PromptsModule,
    RunsModule,
    FilesModule,
    DiffModule,
    HashModule,
  ],
})
export class AppModule {}

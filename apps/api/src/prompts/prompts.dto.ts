import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePromptDto {
  @ApiProperty({ example: 'Write a NestJS JWT auth module with refresh tokens' })
  @IsString()
  @IsNotEmpty()
  text: string;

  @ApiProperty({ example: 'claude-sonnet-4-6' })
  @IsString()
  @IsNotEmpty()
  model: string;

  @ApiProperty({ example: 'claude-code' })
  @IsString()
  @IsNotEmpty()
  tool: string;
}

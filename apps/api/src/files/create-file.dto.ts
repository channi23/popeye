import { IsString, IsNotEmpty, IsBoolean, IsOptional, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateFileDto {
  @ApiProperty({ example: 'src/auth/auth.module.ts' })
  @IsString()
  @IsNotEmpty()
  filePath: string;

  @ApiProperty({ example: 'import { Module } ...' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({ example: '2b0ab4e4e421c176' })
  @IsString()
  @Length(16, 16)
  promptHash: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  injected?: boolean;
}

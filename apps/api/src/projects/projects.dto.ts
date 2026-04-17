import { IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProjectDto {
  @ApiProperty({ example: 'my-api-project' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: '/Users/dev/my-api-project' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  repoPath: string;
}

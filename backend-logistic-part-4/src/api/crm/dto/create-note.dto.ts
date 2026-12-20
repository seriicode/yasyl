import { IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateNoteDto {
  @ApiProperty({
    description: 'Note content',
    example: 'Customer requested expedited shipping',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content!: string;
}

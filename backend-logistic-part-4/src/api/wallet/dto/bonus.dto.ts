import {
  IsUUID,
  IsNumber,
  IsPositive,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class BonusDto {
  @ApiProperty({ description: 'Target user UUID' })
  @IsUUID()
  userId!: string;

  @ApiProperty({ description: 'Bonus amount (USD)', example: 10.0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;

  @ApiPropertyOptional({ description: 'Reason for bonus' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}

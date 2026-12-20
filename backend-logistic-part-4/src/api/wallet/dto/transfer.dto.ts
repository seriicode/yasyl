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

export class TransferDto {
  @ApiProperty({ description: 'Recipient user UUID' })
  @IsUUID()
  toUserId!: string;

  @ApiProperty({ description: 'Amount to transfer (USD)', example: 50.0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;

  @ApiPropertyOptional({ description: 'Transfer description / note' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}

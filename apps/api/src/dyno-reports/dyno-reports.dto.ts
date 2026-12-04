import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateDynoReportDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  vehicle?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(12)
  plate?: string;

  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  @Max(10000)
  maxPower: number;

  @Type(() => Number)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  @Max(10000)
  maxTorque: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(30000)
  peakRpm: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(255)
  fileName?: string;
}

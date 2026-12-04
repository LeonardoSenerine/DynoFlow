import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export const ORDER_STATUSES = ['pendente', 'aprovado', 'recusado'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export class CreateOrderDto {
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Informe o nome do cliente.' })
  @MaxLength(120)
  nomeCliente: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Informe o modelo do carro.' })
  @MaxLength(120)
  modeloCarro: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Informe a placa.' })
  @MaxLength(10)
  placa: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Informe o tipo de combustível.' })
  @MaxLength(80)
  tipoCombustivel: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Informe as modificações do carro.' })
  @MaxLength(500)
  servicoExecutar: string;

  @IsISO8601({}, { message: 'Data de agendamento inválida.' })
  dataAgendamento: string;
}

export class ListOrdersQuery {
  @IsOptional()
  @IsIn(ORDER_STATUSES, { message: 'Status inválido.' })
  status?: OrderStatus;
}

export class UpdateOrderStatusDto {
  @IsIn(['aprovado', 'recusado'], { message: 'Status inválido.' })
  status: 'aprovado' | 'recusado';
}

export class PieceDto {
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Informe a descrição da peça.' })
  @MaxLength(200)
  descricao: string;

  @Type(() => Number)
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: 'Informe uma quantidade positiva.' },
  )
  @Min(0.001, { message: 'Informe uma quantidade positiva.' })
  quantidade: number;

  @Type(() => Number)
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: 'Informe um valor numérico não negativo.' },
  )
  @Min(0, { message: 'Informe um valor numérico não negativo.' })
  valorUnitario: number;
}

export class SaveBudgetDto {
  @Type(() => Number)
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: 'Informe um valor numérico não negativo.' },
  )
  @Min(0, { message: 'Informe um valor numérico não negativo.' })
  valorMaoDeObra: number;

  @IsArray()
  @ArrayMaxSize(100, { message: 'Peças demais neste orçamento.' })
  @ValidateNested({ each: true })
  @Type(() => PieceDto)
  pecasUtilizadas: PieceDto[];
}

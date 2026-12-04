import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class RegisterDto {
  @Transform(trim)
  @IsString()
  @MinLength(3, { message: 'Informe seu nome.' })
  @MaxLength(120, { message: 'Nome muito longo.' })
  displayName: string;

  @Transform(trim)
  @IsEmail({}, { message: 'E-mail inválido.' })
  email: string;

  @Transform(trim)
  @IsString()
  @Matches(/^(?:\D*\d){10,13}\D*$/, {
    message: 'Informe o telefone com DDD.',
  })
  phoneNumber: string;

  @IsIn(['cliente', 'operador'], { message: 'Tipo de cadastro inválido.' })
  role: 'cliente' | 'operador';

  /** Obrigatória para clientes (conferida no serviço). */
  @IsOptional()
  @IsString()
  vehiclePlate?: string;

  @IsString()
  @MinLength(6, { message: 'A senha precisa ter pelo menos 6 caracteres.' })
  @MaxLength(128, { message: 'Senha muito longa.' })
  password: string;
}

export class ReviewUserDto {
  @IsIn(['aprovar', 'recusar'], { message: 'Decisão inválida.' })
  decision: 'aprovar' | 'recusar';

  /** Papel com que a pessoa é liberada (só ao aprovar). */
  @IsOptional()
  @IsIn(['cliente', 'operador'], { message: 'Papel inválido.' })
  role?: 'cliente' | 'operador';
}

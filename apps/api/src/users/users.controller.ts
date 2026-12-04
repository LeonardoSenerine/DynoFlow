import {
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  AllowPending,
  AuthUser,
  CurrentUser,
  Public,
  Roles,
} from '../auth/decorators';
import { RegisterDto, ReviewUserDto } from './users.dto';
import { UsersService } from './users.service';

@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** Cadastro público. A conta nasce pendente de liberação. */
  @Public()
  @Post('auth/register')
  @HttpCode(201)
  async register(@Body() dto: RegisterDto) {
    await this.users.register(dto);
    return {
      message: 'Cadastro enviado! Aguarde a liberação do administrador.',
    };
  }

  /** Ficha de quem está logado (mesmo se ainda pendente). */
  @AllowPending()
  @Get('users/me')
  me(@CurrentUser() user: AuthUser) {
    if (!user.profile) {
      throw new NotFoundException(
        'Seu cadastro não foi encontrado. Fale com o administrador.',
      );
    }
    return user.profile;
  }

  @Roles('admin')
  @Get('users/pending')
  pending() {
    return this.users.listPending();
  }

  @Roles('admin')
  @Get('users/pending/count')
  async pendingCount() {
    return { count: await this.users.countPending() };
  }

  @Roles('admin')
  @Patch('users/:uid/review')
  review(
    @Param('uid') uid: string,
    @Body() dto: ReviewUserDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.review(uid, dto, user.uid);
  }
}

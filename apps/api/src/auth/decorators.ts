import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { UserProfile } from '../users/user.types';
import type { Role } from './roles';

export const IS_PUBLIC_KEY = 'isPublic';
export const ALLOW_PENDING_KEY = 'allowPending';
export const ROLES_KEY = 'roles';

/** Rota aberta, sem login. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Exige login, mas aceita cadastro ainda não liberado (ex.: /users/me). */
export const AllowPending = () => SetMetadata(ALLOW_PENDING_KEY, true);

/** Só os papéis informados podem usar a rota. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export interface AuthUser {
  uid: string;
  email: string | null;
  /** Ficha em users/{uid}; nula se a conta existe sem ficha. */
  profile: UserProfile | null;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest().user,
);

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FirebaseService } from '../firebase/firebase.service';
import { UsersService } from '../users/users.service';
import {
  ALLOW_PENDING_KEY,
  AuthUser,
  IS_PUBLIC_KEY,
  ROLES_KEY,
} from './decorators';
import type { Role } from './roles';

/**
 * Valida o token do Firebase Auth (cabeçalho "Authorization: Bearer ..."),
 * carrega a ficha do usuário e confere status e papel.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly firebase: FirebaseService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request.headers?.authorization);
    if (!token) {
      throw new UnauthorizedException('Faça login para continuar.');
    }

    let uid: string;
    let email: string | null;
    try {
      const decoded = await this.firebase.auth.verifyIdToken(token, true);
      uid = decoded.uid;
      email = decoded.email ?? null;
    } catch {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }

    const profile = await this.users.findById(uid);
    const user: AuthUser = { uid, email, profile };
    request.user = user;

    const allowPending = this.reflector.getAllAndOverride<boolean>(
      ALLOW_PENDING_KEY,
      targets,
    );
    if (allowPending) return true;

    if (!profile) {
      throw new ForbiddenException(
        'Seu cadastro não foi encontrado. Fale com o administrador.',
      );
    }
    if (profile.status === 'recusado') {
      throw new ForbiddenException(
        'Seu cadastro foi recusado. Fale com o administrador.',
      );
    }
    if (profile.status !== 'liberado') {
      throw new ForbiddenException(
        'Seu cadastro está aguardando liberação do administrador.',
      );
    }

    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, targets);
    if (roles?.length && (!profile.role || !roles.includes(profile.role))) {
      throw new ForbiddenException('Você não tem permissão para esta ação.');
    }
    return true;
  }

  private extractToken(header: unknown): string | null {
    if (typeof header !== 'string') return null;
    const [scheme, token] = header.split(' ');
    return scheme === 'Bearer' && token ? token : null;
  }
}

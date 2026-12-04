import 'reflect-metadata';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import type { FirebaseService } from '../firebase/firebase.service';
import type { UserProfile } from '../users/user.types';
import type { UsersService } from '../users/users.service';
import { AuthGuard } from './auth.guard';
import { ALLOW_PENDING_KEY, IS_PUBLIC_KEY, ROLES_KEY } from './decorators';
import { normalizeRole } from './roles';

function profile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    uid: 'u1',
    email: 'a@b.com',
    displayName: 'Teste',
    phoneNumber: '11999990000',
    role: 'operador',
    status: 'liberado',
    vehiclePlate: null,
    createdAt: null,
    ...overrides,
  };
}

function setup(options: {
  metadata?: Record<string, unknown>;
  profile?: UserProfile | null;
  tokenValid?: boolean;
  header?: string;
}) {
  const reflector = {
    getAllAndOverride: (key: string) => options.metadata?.[key],
  } as unknown as Reflector;
  const firebase = {
    auth: {
      verifyIdToken: vi.fn(async () => {
        if (options.tokenValid === false) throw new Error('bad');
        return { uid: 'u1', email: 'a@b.com' };
      }),
    },
  } as unknown as FirebaseService;
  const users = {
    findById: vi.fn(async () =>
      options.profile === undefined ? profile() : options.profile,
    ),
  } as unknown as UsersService;

  const request: Record<string, unknown> = {
    headers: { authorization: options.header ?? 'Bearer token' },
  };
  const context = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => request }),
  } as never;

  return { guard: new AuthGuard(reflector, firebase, users), context, request };
}

describe('AuthGuard', () => {
  it('libera rotas públicas sem token', async () => {
    const { guard, context } = setup({
      metadata: { [IS_PUBLIC_KEY]: true },
      header: '',
    });
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('recusa sem token', async () => {
    const { guard, context } = setup({ header: '' });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('recusa token inválido', async () => {
    const { guard, context } = setup({ tokenValid: false });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('recusa cadastro pendente', async () => {
    const { guard, context } = setup({
      profile: profile({ status: 'pendente' }),
    });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('recusa conta sem ficha', async () => {
    const { guard, context } = setup({ profile: null });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('aceita pendente quando a rota permite', async () => {
    const { guard, context, request } = setup({
      metadata: { [ALLOW_PENDING_KEY]: true },
      profile: profile({ status: 'pendente' }),
    });
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toMatchObject({ uid: 'u1' });
  });

  it('recusa papel errado', async () => {
    const { guard, context } = setup({
      metadata: { [ROLES_KEY]: ['admin'] },
    });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('aceita papel certo', async () => {
    const { guard, context } = setup({
      metadata: { [ROLES_KEY]: ['operador', 'admin'] },
    });
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });
});

describe('normalizeRole', () => {
  it('aceita nomes antigos em inglês', () => {
    expect(normalizeRole('operator')).toBe('operador');
    expect(normalizeRole('Client')).toBe('cliente');
    expect(normalizeRole('admin')).toBe('admin');
    expect(normalizeRole('outro')).toBeNull();
  });
});

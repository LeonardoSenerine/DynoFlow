import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  App,
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from 'firebase-admin/app';
import { Auth, getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';

/**
 * Acesso ao Firebase com credencial de administrador.
 *
 * O SDK de administrador ignora as regras do Firestore: quem controla o
 * acesso é a própria API (veja AuthGuard). Com FIREBASE_AUTH_EMULATOR_HOST e
 * FIRESTORE_EMULATOR_HOST definidos, o SDK usa os emuladores locais.
 */
@Injectable()
export class FirebaseService {
  private readonly logger = new Logger(FirebaseService.name);

  readonly app: App;
  readonly auth: Auth;
  readonly db: Firestore;

  constructor(config: ConfigService) {
    const projectId = config.get<string>('FIREBASE_PROJECT_ID');
    const serviceAccount = config.get<string>('FIREBASE_SERVICE_ACCOUNT');
    const usingEmulators = Boolean(
      config.get<string>('FIRESTORE_EMULATOR_HOST') ||
        config.get<string>('FIREBASE_AUTH_EMULATOR_HOST'),
    );

    const credential = serviceAccount
      ? cert(JSON.parse(serviceAccount))
      : applicationDefault();

    this.app = getApps()[0] ?? initializeApp({ credential, projectId });
    this.auth = getAuth(this.app);
    this.db = getFirestore(this.app);

    this.logger.log(
      usingEmulators
        ? `Firebase: emuladores locais (projeto ${projectId ?? '?'})`
        : `Firebase: projeto ${projectId ?? '(da credencial)'}`,
    );
  }
}

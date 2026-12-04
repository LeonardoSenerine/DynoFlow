import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';

// No navegador o Firebase serve só para o login. Os dados passam pela API.
// Esta configuração é pública por natureza (vai no JavaScript do site).
const env = import.meta.env;
const useEmulators = env.VITE_USE_FIREBASE_EMULATORS === 'true';

const app = initializeApp(
  useEmulators
    ? { apiKey: 'demo-api-key', projectId: 'demo-dyno-flow' }
    : {
        apiKey:
          env.VITE_FIREBASE_API_KEY ?? 'AIzaSyBvreavPGGDUPa6D2oQURUt-DL3BCbfPHM',
        authDomain:
          env.VITE_FIREBASE_AUTH_DOMAIN ?? 'motorart-26fa4.firebaseapp.com',
        projectId: env.VITE_FIREBASE_PROJECT_ID ?? 'motorart-26fa4',
        appId:
          env.VITE_FIREBASE_APP_ID ?? '1:903014945213:web:4ad4318a9052f8b20702d4',
      },
);

export const auth = getAuth(app);
auth.languageCode = 'pt-BR';

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
}

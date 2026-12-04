import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

class DefaultFirebaseOptions {
  static FirebaseOptions get emulator {
    if (kIsWeb) {
      return emulatorWeb;
    }

    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return emulatorAndroid;
      default:
        throw UnsupportedError(
          'Firebase emulator options are not supported for this platform.',
        );
    }
  }

  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      return web;
    }

    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not supported for this platform.',
        );
    }
  }

  static const FirebaseOptions web = FirebaseOptions(
    apiKey: 'AIzaSyBvreavPGGDUPa6D2oQURUt-DL3BCbfPHM',
    appId: '1:903014945213:web:4ad4318a9052f8b20702d4',
    messagingSenderId: '903014945213',
    projectId: 'motorart-26fa4',
    authDomain: 'motorart-26fa4.firebaseapp.com',
    storageBucket: 'motorart-26fa4.firebasestorage.app',
    measurementId: 'G-3DFD0C8SFP',
  );

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyBvreavPGGDUPa6D2oQURUt-DL3BCbfPHM',
    appId: '1:903014945213:android:48058df22ce7f32c0702d4',
    messagingSenderId: '903014945213',
    projectId: 'motorart-26fa4',
    storageBucket: 'motorart-26fa4.firebasestorage.app',
  );

  static const FirebaseOptions emulatorWeb = FirebaseOptions(
    apiKey: 'demo-api-key',
    appId: '1:1234567890:web:0000000000000000000000',
    messagingSenderId: '1234567890',
    projectId: 'demo-dyno-flow-wolwik',
    authDomain: 'demo-dyno-flow-wolwik.firebaseapp.com',
  );

  static const FirebaseOptions emulatorAndroid = FirebaseOptions(
    apiKey: 'demo-api-key',
    appId: '1:1234567890:android:0000000000000000000000',
    messagingSenderId: '1234567890',
    projectId: 'demo-dyno-flow-wolwik',
  );
}

import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'firebase_options.dart';
import 'package:dyno_flow/pages/login_screen.dart';
import 'package:dyno_flow/theme/street_theme.dart';

const _useFirebaseEmulators = bool.fromEnvironment(
  'USE_FIREBASE_EMULATORS',
  defaultValue: false,
);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  if (_useFirebaseEmulators && !kDebugMode) {
    throw StateError('Firebase emulators can only be used in debug builds.');
  }

  await Firebase.initializeApp(
    options: _useFirebaseEmulators
        ? DefaultFirebaseOptions.emulator
        : DefaultFirebaseOptions.currentPlatform,
  );

  if (_useFirebaseEmulators) {
    final host = _firebaseEmulatorHost;
    await FirebaseAuth.instance.useAuthEmulator(host, 9099);
    FirebaseFirestore.instance.useFirestoreEmulator(host, 8080);
  }

  runApp(const MyApp());
}

String get _firebaseEmulatorHost {
  if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) {
    return '127.0.0.1';
  }
  return '10.0.2.2';
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Oficina Dyno App',
      theme: Street.formTheme(ThemeData(useMaterial3: true)),
      home: const LoginScreenWidget(),
      debugShowCheckedModeBanner: false,
    );
  }
}

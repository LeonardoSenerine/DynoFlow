import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/firebase_options.dart';
import 'package:dyno_flow/pages/admin_dashboard.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// Prévia do painel do admin, só em debug e apontando para o emulador local.
/// Nunca conecta ao Firebase de produção.
///
/// flutter run -d chrome -t lib/admin_preview.dart --no-pub
Future<void> main() async {
  if (!kDebugMode) {
    throw StateError('A prévia do painel só pode ser executada em debug.');
  }

  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.emulatorWeb);
  FirebaseFirestore.instance.useFirestoreEmulator('127.0.0.1', 8080);

  runApp(
    MaterialApp(
      title: 'Prévia do painel',
      theme: ThemeData(useMaterial3: true, brightness: Brightness.dark),
      home: const AdminDashboardWidget(),
      debugShowCheckedModeBanner: false,
    ),
  );
}

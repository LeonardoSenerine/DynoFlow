import 'package:dyno_flow/dyno_test_page.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

void main() {
  if (!kDebugMode) {
    throw StateError('A prévia do dinamômetro só pode ser executada em debug.');
  }

  runApp(const DynoPreviewApp());
}

class DynoPreviewApp extends StatelessWidget {
  const DynoPreviewApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Prévia do dinamômetro',
      theme: ThemeData(
        brightness: Brightness.dark,
        useMaterial3: true,
      ),
      initialRoute: '/preview',
      routes: {
        '/': (_) => const _PreviewExitPage(),
        '/preview': (_) => const DynoTestPage(previewMode: true),
      },
      debugShowCheckedModeBanner: false,
    );
  }
}

class _PreviewExitPage extends StatelessWidget {
  const _PreviewExitPage();

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: Color(0xFF090D12),
      body: Center(
        child: Text(
          'Prévia do dinamômetro encerrada.',
          style: TextStyle(color: Colors.white),
        ),
      ),
    );
  }
}

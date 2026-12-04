import 'package:dyno_flow/pages/dyno_history_page.dart';
import 'package:flutter/material.dart';

void main() {
  runApp(const DynoHistoryPreviewApp());
}

class DynoHistoryPreviewApp extends StatelessWidget {
  const DynoHistoryPreviewApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Prévia do histórico',
      theme: ThemeData(
        brightness: Brightness.dark,
        useMaterial3: true,
      ),
      home: const _HistoryPreviewHome(),
      debugShowCheckedModeBanner: false,
    );
  }
}

class _HistoryPreviewHome extends StatelessWidget {
  const _HistoryPreviewHome();

  static final _sampleEntries = <DynoHistoryItem>[
    DynoHistoryItem(
      vehicle: 'BMW 320',
      plate: 'ABC1D23',
      maxPower: 274.9,
      maxTorque: 83.1,
      peakRpm: 5900,
      testedAt: DateTime(2026, 10, 28, 14, 35),
    ),
    DynoHistoryItem(
      vehicle: 'Honda Civic',
      plate: 'XYZ4E56',
      maxPower: 182.4,
      maxTorque: 24.7,
      peakRpm: 6400,
      testedAt: DateTime(2026, 10, 24, 9, 10),
    ),
  ];

  void _openHistory(
    BuildContext context,
    List<DynoHistoryItem> entries,
  ) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => DynoHistoryPage(
          previewEntries: entries,
          onBack: () => Navigator.of(context).pop(),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF101214),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Icon(
                    Icons.speed_rounded,
                    color: Color(0xFF90CAF9),
                    size: 44,
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Prévia do histórico',
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                        ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Escolha o estado da página para visualizar.',
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: const Color(0xFF9AA3AA),
                        ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 28),
                  FilledButton.icon(
                    onPressed: () => _openHistory(context, _sampleEntries),
                    icon: const Icon(Icons.list_alt_rounded),
                    label: const Text('Histórico com registros'),
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    onPressed: () => _openHistory(context, const []),
                    icon: const Icon(Icons.inbox_outlined),
                    label: const Text('Estado vazio'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

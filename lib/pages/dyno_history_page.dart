import 'package:dyno_flow/theme/street_controls.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:flutter/material.dart';

class DynoHistoryItem {
  DynoHistoryItem({
    required this.vehicle,
    required this.plate,
    required this.maxPower,
    required this.maxTorque,
    required this.peakRpm,
    required this.testedAt,
  });

  final String vehicle;
  final String plate;
  final double maxPower;
  final double maxTorque;
  final int peakRpm;
  final DateTime testedAt;
}

class DynoHistoryStore {
  static final List<DynoHistoryItem> _items = [];

  static List<DynoHistoryItem> get items => _items;

  static void add(DynoHistoryItem item) {
    _items.add(item);
    _historyRevision.value++;
  }
}

final ValueNotifier<int> _historyRevision = ValueNotifier(0);

class DynoHistoryPage extends StatelessWidget {
  const DynoHistoryPage({
    super.key,
    this.previewEntries,
    this.onBack,
  });

  final List<DynoHistoryItem>? previewEntries;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    return Theme(
      data: Street.formTheme(Theme.of(context)),
      child: Scaffold(
        backgroundColor: Street.asphalt,
        body: SafeArea(
          child: LayoutBuilder(
            builder: (context, constraints) {
              final compact = constraints.maxWidth < 700;
              final padding = compact ? 18.0 : 40.0;

              return AnimatedBuilder(
                animation: _historyRevision,
                builder: (context, _) {
                  final entries = previewEntries ?? DynoHistoryStore.items;

                  return ListView(
                    padding: EdgeInsets.fromLTRB(padding, 28, padding, 48),
                    children: [
                      Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 1000),
                          child: SizedBox(
                            width: double.infinity,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _buildHeader(context, compact),
                                const SizedBox(height: 28),
                                if (entries.isEmpty)
                                  const Padding(
                                    padding: EdgeInsets.only(top: 40),
                                    child: _EmptyState(),
                                  )
                                else ...[
                                  Padding(
                                    padding: const EdgeInsets.only(bottom: 14),
                                    child: Text(
                                      '${entries.length} '
                                      '${entries.length == 1 ? 'TESTE' : 'TESTES'}',
                                      style: Street.label(size: 12),
                                    ),
                                  ),
                                  for (var i = 0; i < entries.length; i++) ...[
                                    if (i > 0) const SizedBox(height: 16),
                                    _HistoryCard(
                                      entry: entries[i],
                                      compact: compact,
                                    ),
                                  ],
                                ],
                              ],
                            ),
                          ),
                        ),
                      ),
                    ],
                  );
                },
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context, bool compact) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        StreetButton(
          label: 'VOLTAR',
          icon: Icons.arrow_back_rounded,
          height: 46,
          horizontalPadding: 16,
          onPressed: onBack ??
              () {
                if (Navigator.of(context).canPop()) {
                  Navigator.of(context).pop();
                }
              },
        ),
        const SizedBox(height: 28),
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(width: 12, height: 12, color: Street.orange),
            const SizedBox(width: 10),
            Text('DYNO FLOW', style: Street.title(20, spacing: 4)),
          ],
        ),
        const SizedBox(height: 18),
        Text('HISTÓRICO DE TESTES', style: Street.title(compact ? 40 : 64)),
        const SizedBox(height: 10),
        const Text(
          'Resultados dos testes concluídos',
          style: TextStyle(color: Street.muted, fontSize: 14),
        ),
      ],
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.history_rounded, color: Street.muted, size: 44),
          const SizedBox(height: 16),
          Text(
            'NENHUM TESTE NO HISTÓRICO',
            textAlign: TextAlign.center,
            style: Street.title(32, spacing: 1),
          ),
          const SizedBox(height: 10),
          const Text(
            'Os testes concluídos aparecerão aqui.',
            textAlign: TextAlign.center,
            style: TextStyle(color: Street.muted, fontSize: 14),
          ),
        ],
      ),
    );
  }
}

class _HistoryCard extends StatelessWidget {
  const _HistoryCard({required this.entry, required this.compact});

  final DynoHistoryItem entry;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final metrics = [
      _HistoryMetric(
        label: 'Potência máxima',
        value: entry.maxPower.toStringAsFixed(1),
        unit: 'CV',
        color: Street.orange,
      ),
      _HistoryMetric(
        label: 'Torque máximo',
        value: entry.maxTorque.toStringAsFixed(1),
        unit: 'Kgf.m',
        color: Street.paper,
      ),
      _HistoryMetric(
        label: 'RPM do pico',
        value: entry.peakRpm.toString(),
        unit: 'RPM',
        color: Street.paper,
      ),
    ];

    return Container(
      padding: const EdgeInsets.all(22),
      decoration: const BoxDecoration(
        color: Street.panel,
        border: Border(
          left: BorderSide(color: Street.green, width: 4),
          top: BorderSide(color: Street.line),
          right: BorderSide(color: Street.line),
          bottom: BorderSide(color: Street.line),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  entry.vehicle.toUpperCase(),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Street.title(32, spacing: 0.5),
                ),
              ),
              const SizedBox(width: 12),
              const StatusTag(label: 'Concluído', color: Street.green),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
            decoration: BoxDecoration(
              border: Border.all(color: Street.paper, width: 1.5),
            ),
            child: Text(
              entry.plate.toUpperCase(),
              style: Street.title(22, spacing: 2),
            ),
          ),
          const SizedBox(height: 22),
          Container(height: 1, color: Street.line),
          const SizedBox(height: 18),
          if (compact)
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (var i = 0; i < metrics.length; i++) ...[
                  if (i > 0) const SizedBox(height: 18),
                  metrics[i],
                ],
              ],
            )
          else
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [for (final m in metrics) Expanded(child: m)],
            ),
          const SizedBox(height: 22),
          Row(
            children: [
              const Icon(
                Icons.schedule_rounded,
                size: 18,
                color: Street.orange,
              ),
              const SizedBox(width: 10),
              Text(
                _formatDateTime(entry.testedAt),
                style: Street.title(22, spacing: 1),
              ),
            ],
          ),
        ],
      ),
    );
  }

  String _formatDateTime(DateTime dateTime) {
    final day = dateTime.day.toString().padLeft(2, '0');
    final month = dateTime.month.toString().padLeft(2, '0');
    final hour = dateTime.hour.toString().padLeft(2, '0');
    final minute = dateTime.minute.toString().padLeft(2, '0');
    return '$day/$month/${dateTime.year}  •  $hour:$minute';
  }
}

class _HistoryMetric extends StatelessWidget {
  const _HistoryMetric({
    required this.label,
    required this.value,
    required this.unit,
    required this.color,
  });

  final String label;
  final String value;
  final String unit;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label.toUpperCase(), style: Street.label(size: 11)),
        const SizedBox(height: 8),
        Row(
          crossAxisAlignment: CrossAxisAlignment.baseline,
          textBaseline: TextBaseline.alphabetic,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(value, style: Street.title(52, color: color)),
            const SizedBox(width: 8),
            Text(
              unit.toUpperCase(),
              style: Street.label(size: 12),
            ),
          ],
        ),
      ],
    );
  }
}

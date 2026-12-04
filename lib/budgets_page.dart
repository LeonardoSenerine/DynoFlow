import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/flutter_flow/flutter_flow_util.dart';
import 'package:dyno_flow/pages/admin_dashboard.dart';
import 'package:dyno_flow/theme/street_controls.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

final _brlFormat = NumberFormat.currency(
  locale: 'pt_BR',
  symbol: 'R\$ ',
  decimalDigits: 2,
);

enum BudgetStatus {
  awaitingValues,
  approved,
  waitingClient,
}

class BudgetsPage extends StatefulWidget {
  const BudgetsPage({super.key, this.previewBudgets});

  static const routeName = 'BudgetsPage';
  static const routePath = '/budgetsPage';

  /// Só para a prévia visual: dados fictícios no lugar do Firestore.
  final List<Map<String, dynamic>>? previewBudgets;

  @override
  State<BudgetsPage> createState() => _BudgetsPageState();
}

class _BudgetsPageState extends State<BudgetsPage> {
  FirebaseFirestore get _firestore => FirebaseFirestore.instance;

  void _goBack() {
    if (Navigator.canPop(context)) {
      Navigator.pop(context);
      return;
    }
    Navigator.pushReplacement<void, void>(
      context,
      MaterialPageRoute<void>(
        builder: (_) => const AdminDashboardWidget(),
      ),
    );
  }

  BudgetStatus _parseStatus(String? statusStr) {
    switch (statusStr) {
      case 'approved':
        return BudgetStatus.approved;
      case 'waitingClient':
        return BudgetStatus.waitingClient;
      case 'awaitingValues':
      default:
        return BudgetStatus.awaitingValues;
    }
  }

  void _sendBudget(String? docId, String vehicle) {
    if (docId == null) {
      // Prévia visual: nada é gravado.
      showSnackbar(context, 'Prévia: o orçamento não foi enviado.');
      return;
    }
    _firestore.collection('budgets').doc(docId).update({
      'status': 'waitingClient',
    }).then((_) {
      if (!mounted) return;
      showSnackbar(
        context,
        'Orçamento de $vehicle enviado para aprovação do cliente.',
      );
    }).catchError((error) {
      if (!mounted) return;
      showSnackbar(context, 'Erro ao atualizar orçamento: $error');
    });
  }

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

              final preview = widget.previewBudgets;
              if (preview != null) {
                return _buildContent(
                  compact: compact,
                  padding: padding,
                  width: constraints.maxWidth,
                  items: [
                    for (final data in preview) (id: null, data: data),
                  ],
                );
              }

              return StreamBuilder<QuerySnapshot>(
                stream: _firestore.collection('budgets').snapshots(),
                builder: (context, snapshot) {
                  if (snapshot.hasError) {
                    return _Message(
                      title: 'Não foi possível carregar',
                      detail: 'Erro ao carregar dados: ${snapshot.error}',
                      color: Street.error,
                    );
                  }

                  if (snapshot.connectionState == ConnectionState.waiting) {
                    return const Center(
                      child: CircularProgressIndicator(color: Street.orange),
                    );
                  }

                  final docs = snapshot.data?.docs ?? [];
                  return _buildContent(
                    compact: compact,
                    padding: padding,
                    width: constraints.maxWidth,
                    items: [
                      for (final doc in docs)
                        (
                          id: doc.id as String?,
                          data: doc.data() as Map<String, dynamic>,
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

  Widget _buildContent({
    required bool compact,
    required double padding,
    required double width,
    required List<({String? id, Map<String, dynamic> data})> items,
  }) {
    var approvedCount = 0;
    var pendingCount = 0;
    for (final item in items) {
      final status = _parseStatus(item.data['status'] as String?);
      if (status == BudgetStatus.approved) {
        approvedCount++;
      } else {
        pendingCount++;
      }
    }

    final columns = width >= 1000 ? 2 : 1;
    const spacing = 16.0;
    final contentWidth = (width - padding * 2).clamp(0.0, 1240.0);
    final cardWidth = columns == 1
        ? contentWidth
        : (contentWidth - (columns - 1) * spacing) / columns;

    return ListView(
      padding: EdgeInsets.fromLTRB(padding, 28, padding, 48),
      children: [
        Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1240),
            child: SizedBox(
              width: double.infinity,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _BudgetsHeader(
                    compact: compact,
                    pendingCount: pendingCount,
                    approvedCount: approvedCount,
                    onBack: _goBack,
                  ),
                  const SizedBox(height: 28),
                  if (items.isEmpty)
                    const Padding(
                      padding: EdgeInsets.only(top: 40),
                      child: _Message(
                        title: 'Nenhum orçamento',
                        detail: 'Nenhum orçamento encontrado.',
                        color: Street.muted,
                      ),
                    )
                  else
                    Wrap(
                      spacing: spacing,
                      runSpacing: spacing,
                      children: [
                        for (final item in items)
                          SizedBox(
                            width: cardWidth,
                            child: _BudgetCard(
                              data: item.data,
                              status:
                                  _parseStatus(item.data['status'] as String?),
                              onSend: () => _sendBudget(
                                item.id,
                                (item.data['vehicle'] ?? 'Veículo').toString(),
                              ),
                            ),
                          ),
                      ],
                    ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _BudgetsHeader extends StatelessWidget {
  const _BudgetsHeader({
    required this.compact,
    required this.pendingCount,
    required this.approvedCount,
    required this.onBack,
  });

  final bool compact;
  final int pendingCount;
  final int approvedCount;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    final counters = Wrap(
      spacing: 12,
      runSpacing: 12,
      children: [
        _Counter(
          label: 'Aguardando',
          value: pendingCount,
          color: Street.orange,
        ),
        _Counter(
          label: 'Aprovados',
          value: approvedCount,
          color: Street.green,
        ),
      ],
    );

    final texts = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(width: 12, height: 12, color: Street.orange),
            const SizedBox(width: 10),
            Text('DYNO FLOW', style: Street.title(20, spacing: 4)),
          ],
        ),
        const SizedBox(height: 18),
        Text('ORÇAMENTOS', style: Street.title(compact ? 42 : 64)),
        const SizedBox(height: 10),
        const Text(
          'Envie os valores para aprovação do cliente',
          style: TextStyle(color: Street.muted, fontSize: 14),
        ),
      ],
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        StreetButton(
          label: 'VOLTAR AO PAINEL',
          icon: Icons.arrow_back_rounded,
          height: 46,
          horizontalPadding: 16,
          onPressed: onBack,
        ),
        const SizedBox(height: 28),
        if (compact) ...[
          texts,
          const SizedBox(height: 20),
          counters,
        ] else
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [Expanded(child: texts), counters],
          ),
      ],
    );
  }
}

class _Counter extends StatelessWidget {
  const _Counter({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label;
  final int value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(18, 14, 24, 14),
      decoration: BoxDecoration(
        color: Street.panel,
        border: Border(
          left: BorderSide(color: color, width: 4),
          top: const BorderSide(color: Street.line),
          right: const BorderSide(color: Street.line),
          bottom: const BorderSide(color: Street.line),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Text('$value', style: Street.title(44, color: color)),
          const SizedBox(width: 12),
          Padding(
            padding: const EdgeInsets.only(bottom: 4),
            child: Text(label.toUpperCase(), style: Street.label(size: 12)),
          ),
        ],
      ),
    );
  }
}

class _BudgetCard extends StatelessWidget {
  const _BudgetCard({
    required this.data,
    required this.status,
    required this.onSend,
  });

  final Map<String, dynamic> data;
  final BudgetStatus status;
  final VoidCallback onSend;

  String get _statusText {
    switch (status) {
      case BudgetStatus.approved:
        return 'Aprovado';
      case BudgetStatus.waitingClient:
        return 'Aguardando cliente';
      case BudgetStatus.awaitingValues:
        return 'Aguardando valores';
    }
  }

  Color get _statusColor {
    switch (status) {
      case BudgetStatus.approved:
        return Street.green;
      case BudgetStatus.waitingClient:
        return Street.orange;
      case BudgetStatus.awaitingValues:
        return Street.muted;
    }
  }

  @override
  Widget build(BuildContext context) {
    final client = (data['client'] ?? 'Não informado').toString();
    final vehicle = (data['vehicle'] ?? 'Não informado').toString();
    final service = (data['service'] ?? 'Não informado').toString();
    final laborStr = data['labor'] ?? '0';
    final labor = double.tryParse(laborStr.toString()) ?? 0.0;

    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: Street.panel,
        border: Border(
          left: BorderSide(color: _statusColor, width: 4),
          top: const BorderSide(color: Street.line),
          right: const BorderSide(color: Street.line),
          bottom: const BorderSide(color: Street.line),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          LayoutBuilder(
            builder: (context, constraints) {
              final name = Text(
                client.toUpperCase(),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: Street.title(32, spacing: 0.5),
              );
              final tag = StatusTag(label: _statusText, color: _statusColor);

              // Em cartões estreitos a etiqueta vai para baixo do nome, para
              // o nome não ser cortado.
              if (constraints.maxWidth < 440) {
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [name, const SizedBox(height: 12), tag],
                );
              }
              return Row(
                children: [
                  Expanded(child: name),
                  const SizedBox(width: 12),
                  tag,
                ],
              );
            },
          ),
          const SizedBox(height: 20),
          _Field(label: 'Veículo', value: vehicle),
          const SizedBox(height: 16),
          _Field(label: 'Serviço', value: service),
          const SizedBox(height: 22),
          Container(height: 1, color: Street.line),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: Text('MÃO DE OBRA', style: Street.label(size: 12)),
              ),
              Text(
                _brlFormat.format(labor),
                style: Street.title(34, color: Street.green),
              ),
            ],
          ),
          if (status == BudgetStatus.awaitingValues) ...[
            const SizedBox(height: 18),
            StreetButton(
              label: 'ENVIAR PARA APROVAÇÃO',
              icon: Icons.send_rounded,
              kind: StreetButtonKind.primary,
              expand: true,
              height: 52,
              fontSize: 20,
              spacing: 2,
              onPressed: onSend,
            ),
          ],
        ],
      ),
    );
  }
}

class _Field extends StatelessWidget {
  const _Field({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label.toUpperCase(), style: Street.label(size: 11)),
        const SizedBox(height: 6),
        Text(
          value,
          style: const TextStyle(
            color: Street.paper,
            fontSize: 16,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }
}

class _Message extends StatelessWidget {
  const _Message({
    required this.title,
    required this.detail,
    required this.color,
  });

  final String title;
  final String detail;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.request_quote_outlined, color: color, size: 44),
            const SizedBox(height: 16),
            Text(
              title.toUpperCase(),
              textAlign: TextAlign.center,
              style: Street.title(32, spacing: 1),
            ),
            const SizedBox(height: 10),
            Text(
              detail,
              textAlign: TextAlign.center,
              style: const TextStyle(color: Street.muted, fontSize: 14),
            ),
          ],
        ),
      ),
    );
  }
}

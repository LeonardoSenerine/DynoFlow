import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/dyno_test_page.dart';
import 'package:dyno_flow/pages/dyno_history_page.dart';
import 'package:dyno_flow/pages/login_screen.dart';
import 'package:dyno_flow/pages/operator_detail.dart';
import 'package:dyno_flow/theme/street_controls.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

class OperatorHomeWidget extends StatefulWidget {
  const OperatorHomeWidget({super.key, this.previewOrders});

  static const routeName = 'OperatorHome';
  static const routePath = '/operatorHome';

  /// Só para a prévia visual: quando informado, a tela usa estes dados
  /// fictícios em vez de consultar o Firestore. Em produção fica nulo.
  final List<Map<String, dynamic>>? previewOrders;

  @override
  State<OperatorHomeWidget> createState() => _OperatorHomeWidgetState();
}

class _OperatorHomeWidgetState extends State<OperatorHomeWidget> {
  String _selectedFilter = 'pendente';
  bool _isSigningOut = false;
  final Set<String> _updatingOrderIds = {};

  Query<Map<String, dynamic>> _queryByFilter() {
    return FirebaseFirestore.instance
        .collection('ordens_de_servico')
        .where('status', isEqualTo: _selectedFilter);
  }

  Future<void> _updateOrderStatus(
    DocumentReference<Map<String, dynamic>> reference,
    String orderId,
    String newStatus,
  ) async {
    final currentUser = FirebaseAuth.instance.currentUser;
    if (currentUser == null || _updatingOrderIds.contains(orderId)) return;

    final messenger = ScaffoldMessenger.of(context);
    setState(() => _updatingOrderIds.add(orderId));

    try {
      await reference.update({
        'status': newStatus,
        'reviewed_by': currentUser.uid,
        'reviewed_at': FieldValue.serverTimestamp(),
      });

      if (!mounted) return;
      messenger.showSnackBar(
        SnackBar(
          content: Text(
            newStatus == 'aprovado'
                ? 'Agendamento aprovado.'
                : 'Agendamento recusado.',
          ),
        ),
      );
    } on FirebaseException catch (error) {
      if (!mounted) return;
      messenger.showSnackBar(
        SnackBar(
          content: Text(
            'Não foi possível atualizar o agendamento: '
            '${error.message ?? error.code}',
          ),
        ),
      );
    } catch (error) {
      if (!mounted) return;
      messenger.showSnackBar(
        SnackBar(content: Text('Ocorreu um erro: $error')),
      );
    } finally {
      if (mounted) {
        setState(() => _updatingOrderIds.remove(orderId));
      }
    }
  }

  Future<void> _signOut() async {
    if (_isSigningOut) return;

    setState(() => _isSigningOut = true);
    final messenger = ScaffoldMessenger.of(context);

    try {
      await FirebaseAuth.instance.signOut();
      if (!mounted) return;

      Navigator.of(context).pushAndRemoveUntil<void>(
        MaterialPageRoute<void>(
          builder: (_) => const LoginScreenWidget(),
        ),
        (_) => false,
      );
    } catch (_) {
      if (!mounted) return;
      messenger.showSnackBar(
        const SnackBar(content: Text('Não foi possível sair da conta.')),
      );
      setState(() => _isSigningOut = false);
    }
  }

  void _openDynoTest() {
    Navigator.of(context).push<void>(
      MaterialPageRoute<void>(builder: (_) => const DynoTestPage()),
    );
  }

  void _openDynoHistory() {
    Navigator.of(context).push<void>(
      MaterialPageRoute<void>(builder: (_) => const DynoHistoryPage()),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final styledTheme = theme.copyWith(
      brightness: Brightness.dark,
      colorScheme: theme.colorScheme.copyWith(
        brightness: Brightness.dark,
        primary: Street.orange,
        secondary: Street.orange,
        surface: Street.panel,
        onSurface: Street.paper,
      ),
      scaffoldBackgroundColor: Street.asphalt,
    );

    return Theme(
      data: styledTheme,
      child: Scaffold(
        backgroundColor: Street.asphalt,
        body: Stack(
          children: [
            SafeArea(
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final compact = constraints.maxWidth < 700;
                  final padding = compact ? 18.0 : 40.0;

                  return Column(
                    children: [
                      _constrained(
                        padding: EdgeInsets.fromLTRB(padding, 32, padding, 0),
                        child: _buildHeader(compact),
                      ),
                      _constrained(
                        padding: EdgeInsets.fromLTRB(padding, 28, padding, 20),
                        child: _buildToolbar(compact),
                      ),
                      Expanded(child: _buildOrders(padding)),
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _constrained({required EdgeInsets padding, required Widget child}) {
    return Padding(
      padding: padding,
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1240),
          child: SizedBox(width: double.infinity, child: child),
        ),
      ),
    );
  }

  Widget _buildHeader(bool compact) {
    final logout = StreetButton(
      label: _isSigningOut ? 'SAINDO...' : 'SAIR',
      icon: Icons.logout_rounded,
      onPressed: _isSigningOut ? null : _signOut,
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
        Text('PAINEL DO OPERADOR', style: Street.title(compact ? 42 : 64)),
        const SizedBox(height: 10),
        const Text(
          'Gerencie agendamentos e testes',
          style: TextStyle(color: Street.muted, fontSize: 14),
        ),
      ],
    );

    if (compact) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [texts, const SizedBox(height: 18), logout],
      );
    }

    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [Expanded(child: texts), logout],
    );
  }

  Widget _buildToolbar(bool compact) {
    Widget tab(String label, String value) {
      return StreetButton(
        label: label,
        kind: StreetButtonKind.tab,
        selected: _selectedFilter == value,
        expand: compact,
        fontSize: compact ? 17 : 20,
        spacing: compact ? 1 : 2,
        horizontalPadding: compact ? 4 : 22,
        onPressed: () => setState(() => _selectedFilter = value),
      );
    }

    final actions = [
      StreetButton(
        label: 'TESTE DE DINAMÔMETRO',
        icon: Icons.speed_rounded,
        kind: StreetButtonKind.accent,
        onPressed: _openDynoTest,
      ),
      StreetButton(
        label: 'HISTÓRICO DE TESTES',
        icon: Icons.history_rounded,
        onPressed: _openDynoHistory,
      ),
    ];

    if (compact) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: tab('PENDENTES', 'pendente')),
              const SizedBox(width: 8),
              Expanded(child: tab('APROVADOS', 'aprovado')),
              const SizedBox(width: 8),
              Expanded(child: tab('RECUSADOS', 'recusado')),
            ],
          ),
          const SizedBox(height: 10),
          Wrap(spacing: 10, runSpacing: 10, children: actions),
        ],
      );
    }

    return Wrap(
      spacing: 10,
      runSpacing: 10,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        tab('PENDENTES', 'pendente'),
        tab('APROVADOS', 'aprovado'),
        tab('RECUSADOS', 'recusado'),
        const SizedBox(width: 6),
        ...actions,
      ],
    );
  }

  Widget _buildOrders(double padding) {
    final preview = widget.previewOrders;
    if (preview != null) {
      final items =
          preview.where((order) => order['status'] == _selectedFilter).toList();
      return _buildList(padding, [
        for (var i = 0; i < items.length; i++)
          _OrderCard(
            data: items[i],
            status: _selectedFilter,
            isUpdating: false,
            onViewBudget: () {},
            onApprove: () {},
            onRefuse: () {},
          ),
      ]);
    }

    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: _queryByFilter().snapshots(),
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          final error = snapshot.error;
          final errorDetails = error is FirebaseException
              ? 'Código: ${error.code}\n'
                  'Mensagem: ${error.message ?? 'O Firebase não retornou uma mensagem.'}'
              : 'Detalhe: $error';
          return _Message(
            icon: Icons.error_outline_rounded,
            color: Street.error,
            title: 'Não foi possível carregar',
            detail: errorDetails,
          );
        }

        if (!snapshot.hasData) {
          return const Center(
            child: CircularProgressIndicator(color: Street.orange),
          );
        }

        final docs = snapshot.data!.docs.toList()
          ..sort((a, b) {
            final dateA = a.data()['dataAgendamento'];
            final dateB = b.data()['dataAgendamento'];

            if (dateA is Timestamp && dateB is Timestamp) {
              return dateA.compareTo(dateB);
            }
            if (dateA is Timestamp) return -1;
            if (dateB is Timestamp) return 1;
            return 0;
          });

        return _buildList(padding, [
          for (final doc in docs)
            _OrderCard(
              data: doc.data(),
              status: _selectedFilter,
              isUpdating: _updatingOrderIds.contains(doc.id),
              onViewBudget: () {
                Navigator.of(context).push<void>(
                  MaterialPageRoute<void>(
                    builder: (_) => OperatorDetailWidget(order: doc),
                  ),
                );
              },
              onApprove: () =>
                  _updateOrderStatus(doc.reference, doc.id, 'aprovado'),
              onRefuse: () =>
                  _updateOrderStatus(doc.reference, doc.id, 'recusado'),
            ),
        ]);
      },
    );
  }

  Widget _buildList(double padding, List<Widget> cards) {
    if (cards.isEmpty) {
      return const _Message(
        icon: Icons.directions_car_filled_outlined,
        color: Street.muted,
        title: 'Nenhum agendamento',
        detail: 'Não há registros nesta lista.',
      );
    }

    return ListView(
      padding: EdgeInsets.fromLTRB(padding, 0, padding, 48),
      children: [
        Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1240),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Text(
                    '${cards.length} '
                    '${cards.length == 1 ? 'AGENDAMENTO' : 'AGENDAMENTOS'}',
                    style: Street.label(size: 12),
                  ),
                ),
                for (var i = 0; i < cards.length; i++) ...[
                  if (i > 0) const SizedBox(height: 16),
                  cards[i],
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}

Color _statusColor(String status) {
  switch (status) {
    case 'aprovado':
      return Street.green;
    case 'recusado':
      return Street.error;
    case 'pendente':
    default:
      return Street.orange;
  }
}

String _formatDate(Object? value) {
  if (value is! Timestamp) return 'DATA NÃO INFORMADA';
  final date = value.toDate();
  String two(int n) => n.toString().padLeft(2, '0');
  return '${two(date.day)}/${two(date.month)}/${date.year}  •  '
      '${two(date.hour)}:${two(date.minute)}';
}

class _OrderCard extends StatelessWidget {
  const _OrderCard({
    required this.data,
    required this.status,
    required this.isUpdating,
    required this.onViewBudget,
    required this.onApprove,
    required this.onRefuse,
  });

  final Map<String, dynamic> data;
  final String status;
  final bool isUpdating;
  final VoidCallback onViewBudget;
  final VoidCallback onApprove;
  final VoidCallback onRefuse;

  String _text(String key) => (data[key] ?? '-').toString();

  @override
  Widget build(BuildContext context) {
    final color = _statusColor(status);

    return Container(
      decoration: BoxDecoration(
        color: Street.panel,
        border: Border(
          left: BorderSide(color: color, width: 4),
          top: const BorderSide(color: Street.line),
          right: const BorderSide(color: Street.line),
          bottom: const BorderSide(color: Street.line),
        ),
      ),
      padding: const EdgeInsets.all(22),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  (data['nomeCliente'] ?? 'Cliente').toString().toUpperCase(),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Street.title(34, spacing: 0.5),
                ),
              ),
              const SizedBox(width: 12),
              StatusTag(label: status, color: color),
            ],
          ),
          const SizedBox(height: 20),
          LayoutBuilder(
            builder: (context, constraints) {
              final modelo =
                  _Info(label: 'Modelo', value: _text('modeloCarro'));
              final placa = _Info(
                label: 'Placa',
                value: _text('placa'),
                plate: true,
              );
              final combustivel = _Info(
                label: 'Combustível',
                value: _text('tipoCombustivel'),
              );
              final servico = _Info(
                label: 'Serviço',
                value: _text('servicoExecutar'),
              );

              // Em telas largas as colunas têm proporção fixa, assim ficam
              // alinhadas de um cartão para o outro.
              if (constraints.maxWidth >= 640) {
                return Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(flex: 3, child: modelo),
                    Expanded(flex: 2, child: placa),
                    Expanded(flex: 2, child: combustivel),
                    Expanded(flex: 5, child: servico),
                  ],
                );
              }
              return Wrap(
                spacing: 24,
                runSpacing: 18,
                children: [modelo, placa, combustivel, servico],
              );
            },
          ),
          const SizedBox(height: 22),
          Container(height: 1, color: Street.line),
          const SizedBox(height: 18),
          // SizedBox: o Wrap só empurra os botões para a direita se tiver a
          // largura toda do cartão.
          SizedBox(
            width: double.infinity,
            child: Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 16,
              runSpacing: 14,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.schedule_rounded,
                      size: 20,
                      color: Street.orange,
                    ),
                    const SizedBox(width: 10),
                    Text(
                      _formatDate(data['dataAgendamento']),
                      style: Street.title(24, spacing: 1),
                    ),
                  ],
                ),
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    StreetButton(
                      label: 'VER ORÇAMENTO',
                      icon: Icons.receipt_long_rounded,
                      kind: StreetButtonKind.accent,
                      onPressed: onViewBudget,
                    ),
                    if (status == 'pendente') ...[
                      StreetButton(
                        label: 'RECUSAR',
                        kind: StreetButtonKind.danger,
                        spacing: 2,
                        onPressed: isUpdating ? null : onRefuse,
                      ),
                      StreetButton(
                        label: 'APROVAR',
                        kind: StreetButtonKind.primary,
                        fontSize: 20,
                        spacing: 2,
                        horizontalPadding: 24,
                        loading: isUpdating,
                        onPressed: onApprove,
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Info extends StatelessWidget {
  const _Info({required this.label, required this.value, this.plate = false});

  final String label;
  final String value;
  final bool plate;

  @override
  Widget build(BuildContext context) {
    return ConstrainedBox(
      constraints: const BoxConstraints(minWidth: 130, maxWidth: 360),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(label.toUpperCase(), style: Street.label(size: 11)),
          const SizedBox(height: 8),
          if (plate)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
              decoration: BoxDecoration(
                border: Border.all(color: Street.paper, width: 1.5),
              ),
              child: Text(
                value.toUpperCase(),
                style: Street.title(22, spacing: 2),
              ),
            )
          else
            Text(
              value,
              style: const TextStyle(
                color: Street.paper,
                fontSize: 16,
                fontWeight: FontWeight.w600,
              ),
            ),
        ],
      ),
    );
  }
}

class _Message extends StatelessWidget {
  const _Message({
    required this.icon,
    required this.color,
    required this.title,
    required this.detail,
  });

  final IconData icon;
  final Color color;
  final String title;
  final String detail;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, color: color, size: 44),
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

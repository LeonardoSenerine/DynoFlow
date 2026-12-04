import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/theme/street_controls.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

/// Fichas que estão aguardando liberação do administrador.
Query<Map<String, dynamic>> _pendingQuery() => FirebaseFirestore.instance
    .collection('users')
    .where('status', isEqualTo: 'pendente');

DateTime? _toDate(Object? value) => value is Timestamp ? value.toDate() : null;

/// Sininho com contador de pendentes. Ao tocar, abre a lista.
class PendingUsersBadgeButton extends StatelessWidget {
  const PendingUsersBadgeButton({super.key, this.compact = false});

  final bool compact;

  void _open(BuildContext context) {
    Navigator.push<void>(
      context,
      MaterialPageRoute<void>(builder: (_) => const PendingUsersPage()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: _pendingQuery().snapshots(),
      builder: (context, snapshot) {
        final count = snapshot.data?.docs.length ?? 0;

        if (compact) {
          return StreetButton(
            label: count > 0
                ? 'CADASTROS PENDENTES ($count)'
                : 'CADASTROS PENDENTES',
            icon: Icons.notifications_none_rounded,
            height: 50,
            fontSize: 17,
            spacing: 1.6,
            horizontalPadding: 16,
            onPressed: () => _open(context),
          );
        }

        return StreetInteractive(
          tooltip: 'Cadastros pendentes',
          onTap: () => _open(context),
          builder: (context, hovered, pressed, focused) {
            return AnimatedContainer(
              duration: const Duration(milliseconds: 110),
              width: 50,
              height: 50,
              transform: pressed
                  ? Matrix4.translationValues(0, 1, 0)
                  : Matrix4.identity(),
              decoration: BoxDecoration(
                color: pressed
                    ? Street.paper.withValues(alpha: 0.14)
                    : hovered
                        ? Street.paper.withValues(alpha: 0.07)
                        : Colors.transparent,
                border: Border.all(
                  color: hovered || pressed ? Street.paper : Street.line,
                  width: 1.5,
                ),
              ),
              foregroundDecoration: focused
                  ? BoxDecoration(
                      border: Border.all(color: Street.paper, width: 2),
                    )
                  : null,
              child: Center(
                child: Badge(
                  isLabelVisible: count > 0,
                  label: Text('$count'),
                  backgroundColor: Street.orange,
                  textColor: Street.asphalt,
                  child: const Icon(
                    Icons.notifications_none_rounded,
                    color: Street.paper,
                  ),
                ),
              ),
            );
          },
        );
      },
    );
  }
}

class PendingUsersPage extends StatelessWidget {
  const PendingUsersPage({super.key, this.previewUsers});

  /// Só para a prévia visual: dados fictícios no lugar do Firestore.
  final List<Map<String, dynamic>>? previewUsers;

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

              return Column(
                children: [
                  Padding(
                    padding: EdgeInsets.fromLTRB(padding, 28, padding, 0),
                    child: Center(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 1000),
                        child: SizedBox(
                          width: double.infinity,
                          child: _buildHeader(context, compact),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  Expanded(child: _buildList(padding)),
                ],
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
          onPressed: () => Navigator.of(context).maybePop(),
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
        Text('CADASTROS PENDENTES', style: Street.title(compact ? 40 : 64)),
        const SizedBox(height: 10),
        const Text(
          'Pessoas aguardando liberação de acesso',
          style: TextStyle(color: Street.muted, fontSize: 14),
        ),
      ],
    );
  }

  Widget _buildList(double padding) {
    final preview = previewUsers;
    if (preview != null) {
      return _buildCards(
        padding,
        [for (final user in preview) _PendingUserCard(previewData: user)],
      );
    }

    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: _pendingQuery().snapshots(),
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          return const _CenteredMessage(
            title: 'Não foi possível carregar',
            detail: 'Verifique as regras de segurança do Firestore.',
            color: Street.error,
          );
        }
        if (!snapshot.hasData) {
          return const Center(
            child: CircularProgressIndicator(color: Street.orange),
          );
        }

        final docs = snapshot.data!.docs.toList()
          ..sort((a, b) {
            final da = _toDate(a.data()['created_time']);
            final db = _toDate(b.data()['created_time']);
            if (da == null && db == null) return 0;
            if (da == null) return 1;
            if (db == null) return -1;
            return da.compareTo(db); // mais antigos primeiro
          });

        return _buildCards(
          padding,
          [
            for (final doc in docs)
              _PendingUserCard(key: ValueKey(doc.id), doc: doc),
          ],
        );
      },
    );
  }

  Widget _buildCards(double padding, List<Widget> cards) {
    if (cards.isEmpty) {
      return const _CenteredMessage(
        title: 'Nenhum cadastro pendente',
        detail: 'Ninguém está aguardando liberação.',
        color: Street.muted,
      );
    }

    return ListView(
      padding: EdgeInsets.fromLTRB(padding, 0, padding, 48),
      children: [
        Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1000),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Text(
                    '${cards.length} '
                    '${cards.length == 1 ? 'CADASTRO' : 'CADASTROS'}',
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

class _CenteredMessage extends StatelessWidget {
  const _CenteredMessage({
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
            Icon(Icons.person_search_outlined, color: color, size: 44),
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

class _PendingUserCard extends StatefulWidget {
  const _PendingUserCard({super.key, this.doc, this.previewData})
      : assert(doc != null || previewData != null);

  final QueryDocumentSnapshot<Map<String, dynamic>>? doc;

  /// Só para a prévia visual: nada é gravado.
  final Map<String, dynamic>? previewData;

  @override
  State<_PendingUserCard> createState() => _PendingUserCardState();
}

class _PendingUserCardState extends State<_PendingUserCard> {
  late String _role;
  bool _busy = false;

  Map<String, dynamic> get _data => widget.previewData ?? widget.doc!.data();

  @override
  void initState() {
    super.initState();
    final pedido = (_data['role'] ?? '').toString().toLowerCase();
    // O admin só pode liberar como cliente ou funcionário
    _role =
        (pedido == 'operador' || pedido == 'operator') ? 'operador' : 'cliente';
  }

  Future<void> _decide({required bool approve}) async {
    if (_busy) return;
    final messenger = ScaffoldMessenger.of(context);

    if (!approve) {
      final confirmar = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('RECUSAR CADASTRO?'),
          content: const Text('A pessoa continuará sem acesso ao app.'),
          actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
          actions: [
            StreetButton(
              label: 'CANCELAR',
              onPressed: () => Navigator.pop(ctx, false),
            ),
            StreetButton(
              label: 'RECUSAR',
              kind: StreetButtonKind.primary,
              onPressed: () => Navigator.pop(ctx, true),
            ),
          ],
        ),
      );
      if (confirmar != true) return;
    }

    final doc = widget.doc;
    if (doc == null) {
      // Prévia visual: nada é gravado.
      messenger.showSnackBar(
        const SnackBar(content: Text('Prévia: nada foi salvo.')),
      );
      return;
    }

    setState(() => _busy = true);
    try {
      final dados = <String, dynamic>{
        'status': approve ? 'liberado' : 'recusado',
        'reviewed_by': FirebaseAuth.instance.currentUser?.uid,
      };
      if (approve) {
        dados['role'] = _role;
        dados['approved_at'] = FieldValue.serverTimestamp();
      } else {
        dados['rejected_at'] = FieldValue.serverTimestamp();
      }
      await doc.reference.update(dados);
      messenger.showSnackBar(
        SnackBar(
          content: Text(approve ? 'Cadastro aprovado.' : 'Cadastro recusado.'),
        ),
      );
    } catch (_) {
      messenger.showSnackBar(
        const SnackBar(
          content: Text('Não foi possível salvar. Tente novamente.'),
        ),
      );
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final data = _data;
    final nome =
        (data['display_name'] ?? data['name'] ?? 'Sem nome').toString();
    final email = (data['email'] ?? '').toString();
    final telefone = (data['phone_number'] ?? '').toString();
    final placa = (data['vehicle_plate'] ?? '').toString();
    final pedido = (data['role'] ?? '').toString().toLowerCase();
    final pediuFuncionario = pedido == 'operador' || pedido == 'operator';
    final criado = _toDate(data['created_time']);

    return Container(
      padding: const EdgeInsets.all(22),
      decoration: const BoxDecoration(
        color: Street.panel,
        border: Border(
          left: BorderSide(color: Street.orange, width: 4),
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
                  nome.toUpperCase(),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Street.title(32, spacing: 0.5),
                ),
              ),
              const SizedBox(width: 12),
              StatusTag(
                label: pediuFuncionario ? 'Funcionário' : 'Cliente',
                color: Street.muted,
              ),
            ],
          ),
          const SizedBox(height: 20),
          Wrap(
            spacing: 32,
            runSpacing: 18,
            children: [
              if (email.isNotEmpty) _Info(label: 'E-mail', value: email),
              if (telefone.isNotEmpty)
                _Info(label: 'Telefone', value: telefone),
              if (placa.isNotEmpty)
                _Info(label: 'Placa', value: placa, plate: true),
              if (criado != null)
                _Info(
                  label: 'Cadastro em',
                  value: DateFormat('dd/MM/yyyy  •  HH:mm').format(criado),
                ),
            ],
          ),
          const SizedBox(height: 22),
          Container(height: 1, color: Street.line),
          const SizedBox(height: 18),
          Text('LIBERAR COMO', style: Street.label()),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: StreetButton(
                  label: 'CLIENTE',
                  kind: StreetButtonKind.tab,
                  selected: _role == 'cliente',
                  expand: true,
                  spacing: 2,
                  horizontalPadding: 8,
                  onPressed:
                      _busy ? null : () => setState(() => _role = 'cliente'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: StreetButton(
                  label: 'FUNCIONÁRIO',
                  kind: StreetButtonKind.tab,
                  selected: _role == 'operador',
                  expand: true,
                  spacing: 2,
                  horizontalPadding: 8,
                  onPressed:
                      _busy ? null : () => setState(() => _role = 'operador'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),
          Row(
            children: [
              Expanded(
                child: StreetButton(
                  label: 'RECUSAR',
                  kind: StreetButtonKind.danger,
                  expand: true,
                  height: 52,
                  spacing: 2,
                  onPressed: _busy ? null : () => _decide(approve: false),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                flex: 2,
                child: StreetButton(
                  label: 'APROVAR',
                  kind: StreetButtonKind.primary,
                  expand: true,
                  height: 52,
                  fontSize: 22,
                  spacing: 3,
                  loading: _busy,
                  onPressed: () => _decide(approve: true),
                ),
              ),
            ],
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
      constraints: const BoxConstraints(minWidth: 130, maxWidth: 380),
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

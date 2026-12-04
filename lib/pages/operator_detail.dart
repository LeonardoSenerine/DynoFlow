import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/theme/street_controls.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

class OperatorDetailWidget extends StatefulWidget {
  const OperatorDetailWidget({
    super.key,
    this.order,
    this.previewData,
  }) : assert(
          order != null || previewData != null,
          'Informe a ordem (produção) ou previewData (prévia visual).',
        );

  static const routeName = 'OperatorDetail';
  static const routePath = '/operatorDetail';

  final QueryDocumentSnapshot<Map<String, dynamic>>? order;

  /// Só para a prévia visual: dados fictícios no lugar do documento.
  /// Em produção fica nulo e a tela usa [order].
  final Map<String, dynamic>? previewData;

  @override
  State<OperatorDetailWidget> createState() => _OperatorDetailWidgetState();
}

class _OperatorDetailWidgetState extends State<OperatorDetailWidget> {
  static final _currency = NumberFormat.currency(
    locale: 'pt_BR',
    symbol: 'R\$ ',
    decimalDigits: 2,
  );

  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _laborController;
  final List<_PieceEntry> _pieces = [];
  bool _isSaving = false;

  Map<String, dynamic> get _data => widget.previewData ?? widget.order!.data();

  @override
  void initState() {
    super.initState();
    final data = _data;
    _laborController = TextEditingController(
      text: _initialAmount(data['valorMaoDeObra']),
    );
    final savedPieces = data['pecasUtilizadas'];
    if (savedPieces is List) {
      for (final savedPiece in savedPieces) {
        if (savedPiece is Map) {
          _pieces.add(
            _PieceEntry(
              description: (savedPiece['descricao'] ?? '').toString(),
              quantity: _initialAmount(savedPiece['quantidade']),
              unitPrice: _initialAmount(savedPiece['valorUnitario']),
            ),
          );
        }
      }
    }
  }

  @override
  void dispose() {
    _laborController.dispose();
    for (final piece in _pieces) {
      piece.dispose();
    }
    super.dispose();
  }

  String _initialAmount(Object? value) => value?.toString() ?? '0';

  double? _parseNumber(String? value) {
    final trimmed = value?.trim();
    if (trimmed == null) return null;
    final normalized = trimmed.contains(',')
        ? trimmed.replaceAll('.', '').replaceAll(',', '.')
        : trimmed;
    final number = double.tryParse(normalized);
    return number != null && number.isFinite ? number : null;
  }

  double? _parseAmount(String? value) {
    final amount = _parseNumber(value);
    return amount != null && amount >= 0 ? amount : null;
  }

  double? _parseQuantity(String? value) {
    final quantity = _parseNumber(value);
    return quantity != null && quantity > 0 ? quantity : null;
  }

  String? _validateAmount(String? value) => _parseAmount(value) == null
      ? 'Informe um valor numérico não negativo.'
      : null;

  String? _validateQuantity(String? value) =>
      _parseQuantity(value) == null ? 'Informe uma quantidade positiva.' : null;

  String? _validateDescription(String? value) =>
      value == null || value.trim().isEmpty
          ? 'Informe a descrição da peça.'
          : null;

  double? _pieceSubtotal(_PieceEntry piece) {
    final quantity = _parseQuantity(piece.quantityController.text);
    final unitPrice = _parseAmount(piece.unitPriceController.text);
    if (quantity == null || unitPrice == null) return null;
    final subtotal = quantity * unitPrice;
    return subtotal.isFinite ? subtotal : null;
  }

  double? get _partsTotal {
    var total = 0.0;
    for (final piece in _pieces) {
      final subtotal = _pieceSubtotal(piece);
      if (subtotal == null) return null;
      total += subtotal;
      if (!total.isFinite) return null;
    }
    return total;
  }

  double? get _total {
    final parts = _partsTotal;
    final labor = _parseAmount(_laborController.text);
    if (parts == null || labor == null) return null;
    final total = parts + labor;
    return total.isFinite ? total : null;
  }

  Future<void> _saveBudget() async {
    if (_isSaving || _formKey.currentState?.validate() != true) return;

    final labor = _parseAmount(_laborController.text);
    final messenger = ScaffoldMessenger.of(context);
    final savedPieces = <Map<String, Object>>[];
    var parts = 0.0;
    for (final piece in _pieces) {
      final description = piece.descriptionController.text.trim();
      final quantity = _parseQuantity(piece.quantityController.text);
      final unitPrice = _parseAmount(piece.unitPriceController.text);
      if (description.isEmpty || quantity == null || unitPrice == null) {
        messenger.showSnackBar(
          const SnackBar(
            content: Text('Confira os dados informados para cada peça.'),
          ),
        );
        return;
      }

      final subtotal = quantity * unitPrice;
      if (!subtotal.isFinite || !(parts + subtotal).isFinite) {
        messenger.showSnackBar(
          const SnackBar(
            content: Text('A soma dos valores das peças está fora do limite.'),
          ),
        );
        return;
      }
      parts += subtotal;
      savedPieces.add({
        'descricao': description,
        'quantidade': quantity,
        'valorUnitario': unitPrice,
      });
    }

    if (labor == null || !(parts + labor).isFinite) {
      messenger.showSnackBar(
        const SnackBar(
          content: Text('Confira os valores do orçamento antes de salvar.'),
        ),
      );
      return;
    }

    final order = widget.order;
    if (order == null) {
      // Prévia visual: nada é gravado.
      messenger.showSnackBar(
        const SnackBar(content: Text('Prévia: o orçamento não foi salvo.')),
      );
      return;
    }

    setState(() => _isSaving = true);

    try {
      await order.reference.update({
        'valorPecas': parts,
        'valorMaoDeObra': labor,
        'pecasUtilizadas': savedPieces,
      });

      if (!mounted) return;
      messenger
        ..hideCurrentSnackBar()
        ..showSnackBar(
          const SnackBar(content: Text('Orçamento salvo com sucesso.')),
        );
    } on FirebaseException catch (error) {
      if (!mounted) return;
      messenger
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            content: Text(
              'Não foi possível salvar o orçamento '
              '(${error.code}): '
              '${error.message ?? 'O Firebase não retornou uma mensagem.'}',
            ),
          ),
        );
    } catch (error) {
      if (!mounted) return;
      messenger
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(content: Text('Ocorreu um erro ao salvar: $error')),
        );
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  String _displayValue(Object? value) {
    if (value == null || value.toString().trim().isEmpty) return '-';
    return value.toString();
  }

  void _addPiece() {
    setState(() {
      _pieces.add(_PieceEntry());
    });
  }

  void _removePiece(int index) {
    setState(() {
      _pieces.removeAt(index).dispose();
    });
  }

  String _appointmentDate(Object? value) {
    final date = switch (value) {
      Timestamp timestamp => timestamp.toDate(),
      DateTime dateTime => dateTime,
      _ => null,
    };
    return date == null
        ? 'Data não informada'
        : DateFormat('dd/MM/yyyy  •  HH:mm').format(date);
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

  ThemeData _styledTheme(ThemeData theme) {
    const radius = BorderRadius.zero;

    return theme.copyWith(
      brightness: Brightness.dark,
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: Street.orange,
        selectionColor: Street.orange.withValues(alpha: 0.35),
        selectionHandleColor: Street.orange,
      ),
      colorScheme: theme.colorScheme.copyWith(
        brightness: Brightness.dark,
        primary: Street.orange,
        secondary: Street.orange,
        surface: Street.panel,
        onSurface: Street.paper,
      ),
      scaffoldBackgroundColor: Street.asphalt,
      inputDecorationTheme: const InputDecorationTheme(
        filled: true,
        fillColor: Street.asphalt,
        labelStyle: TextStyle(color: Street.muted),
        floatingLabelStyle: TextStyle(
          color: Street.orange,
          fontWeight: FontWeight.w700,
        ),
        suffixStyle: TextStyle(color: Street.muted),
        errorStyle: TextStyle(color: Street.error, fontSize: 12),
        contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        border: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: Street.line, width: 1.5),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: Street.line, width: 1.5),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: Street.orange, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: Street.error, width: 1.5),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: Street.error, width: 2),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final data = _data;
    final status = _displayValue(data['status']);
    final statusColor = _statusColor(status);

    return Theme(
      data: _styledTheme(Theme.of(context)),
      child: Scaffold(
        backgroundColor: Street.asphalt,
        body: Stack(
          children: [
            SafeArea(
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final compact = constraints.maxWidth < 700;
                  final wide = constraints.maxWidth >= 1000;
                  final padding = compact ? 18.0 : 40.0;

                  final infoPanel = _buildInfoPanel(data, status, statusColor);
                  final budgetPanel = _buildBudgetPanel();

                  return SingleChildScrollView(
                    padding: EdgeInsets.fromLTRB(padding, 28, padding, 56),
                    child: Center(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 1240),
                        child: SizedBox(
                          width: double.infinity,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              StreetButton(
                                label: 'VOLTAR PARA ORDENS',
                                icon: Icons.arrow_back_rounded,
                                height: 46,
                                horizontalPadding: 16,
                                onPressed: () =>
                                    Navigator.of(context).maybePop(),
                              ),
                              const SizedBox(height: 28),
                              _buildHeader(compact),
                              const SizedBox(height: 32),
                              if (wide)
                                Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Expanded(flex: 4, child: infoPanel),
                                    const SizedBox(width: 18),
                                    Expanded(flex: 7, child: budgetPanel),
                                  ],
                                )
                              else ...[
                                infoPanel,
                                const SizedBox(height: 18),
                                budgetPanel,
                              ],
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(bool compact) {
    return Column(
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
        Text('DETALHE DA ORDEM', style: Street.title(compact ? 42 : 64)),
        const SizedBox(height: 10),
        const Text(
          'Dados do serviço e orçamento',
          style: TextStyle(color: Street.muted, fontSize: 14),
        ),
      ],
    );
  }

  Widget _buildInfoPanel(
    Map<String, dynamic> data,
    String status,
    Color statusColor,
  ) {
    return StreetPanel(
      title: 'Ordem de serviço',
      trailing: StatusTag(label: status, color: statusColor),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            _displayValue(data['nomeCliente']).toUpperCase(),
            style: Street.title(40, spacing: 0.5),
          ),
          const SizedBox(height: 24),
          _DetailRow(
              label: 'Modelo', value: _displayValue(data['modeloCarro'])),
          _DetailRow(
            label: 'Placa',
            value: _displayValue(data['placa']),
            plate: true,
          ),
          _DetailRow(
            label: 'Combustível',
            value: _displayValue(data['tipoCombustivel']),
          ),
          _DetailRow(
            label: 'Serviço',
            value: _displayValue(data['servicoExecutar']),
          ),
          _DetailRow(
            label: 'Agendamento',
            value: _appointmentDate(data['dataAgendamento']),
            highlight: true,
            last: true,
          ),
        ],
      ),
    );
  }

  Widget _buildBudgetPanel() {
    return StreetPanel(
      title: 'Orçamento do serviço',
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Wrap: em telas estreitas o botão desce para a linha de baixo.
            SizedBox(
              width: double.infinity,
              child: Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 12,
                runSpacing: 12,
                children: [
                  Text(
                    'PEÇAS UTILIZADAS',
                    style: Street.title(22, spacing: 1.5),
                  ),
                  StreetButton(
                    label: 'ADICIONAR PEÇA',
                    icon: Icons.add_rounded,
                    kind: StreetButtonKind.accent,
                    height: 46,
                    horizontalPadding: 16,
                    onPressed: _isSaving ? null : _addPiece,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            if (_pieces.isEmpty)
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  color: Street.raised,
                  border: Border.all(color: Street.line),
                ),
                child: const Text(
                  'Nenhuma peça adicionada.',
                  style: TextStyle(color: Street.muted, fontSize: 14),
                ),
              )
            else
              for (var index = 0; index < _pieces.length; index++) ...[
                _buildPieceEditor(index),
                if (index < _pieces.length - 1) const SizedBox(height: 12),
              ],
            const SizedBox(height: 24),
            LayoutBuilder(
              builder: (context, constraints) {
                final laborField = _amountField(
                  controller: _laborController,
                  label: 'Valor da mão de obra',
                );
                if (constraints.maxWidth < 520) {
                  return Column(
                    children: [
                      _partsAmountSummary(),
                      const SizedBox(height: 14),
                      laborField,
                    ],
                  );
                }
                return Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: _partsAmountSummary()),
                    const SizedBox(width: 14),
                    Expanded(child: laborField),
                  ],
                );
              },
            ),
            const SizedBox(height: 18),
            _buildTotal(),
            const SizedBox(height: 18),
            StreetButton(
              label: 'SALVAR ORÇAMENTO',
              kind: StreetButtonKind.primary,
              expand: true,
              height: 58,
              fontSize: 24,
              spacing: 3,
              loading: _isSaving,
              onPressed: _saveBudget,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTotal() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(22, 18, 22, 18),
      decoration: const BoxDecoration(
        color: Street.raised,
        border: Border(
          left: BorderSide(color: Street.orange, width: 4),
          top: BorderSide(color: Street.line),
          right: BorderSide(color: Street.line),
          bottom: BorderSide(color: Street.line),
        ),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text('TOTAL DO ORÇAMENTO', style: Street.label(size: 12)),
          ),
          const SizedBox(width: 12),
          Flexible(
            child: FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerRight,
              child: Text(
                _total == null ? '—' : _currency.format(_total),
                style: Street.title(48, color: Street.orange),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPieceEditor(int index) {
    final piece = _pieces[index];
    final subtotal = _pieceSubtotal(piece);
    return Container(
      key: ObjectKey(piece),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Street.raised,
        border: Border.all(color: Street.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(
                'PEÇA ${(index + 1).toString().padLeft(2, '0')}',
                softWrap: false,
                style: Street.title(22, spacing: 1.5),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerRight,
                  child: Text(
                    subtotal == null
                        ? 'SUBTOTAL —'
                        : 'SUBTOTAL ${_currency.format(subtotal)}',
                    style: Street.title(
                      18,
                      color: Street.orange,
                      spacing: 1,
                      weight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 4),
              StreetIconButton(
                tooltip: 'Remover peça',
                onPressed: _isSaving ? null : () => _removePiece(index),
                color: Street.error,
                icon: Icons.delete_outline_rounded,
              ),
            ],
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: piece.descriptionController,
            style: const TextStyle(color: Street.paper, fontSize: 16),
            cursorColor: Street.orange,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(
              labelText: 'Descrição / nome da peça',
            ),
            validator: _validateDescription,
          ),
          const SizedBox(height: 14),
          LayoutBuilder(
            builder: (context, constraints) {
              final quantityField = _pieceNumberField(
                controller: piece.quantityController,
                label: 'Quantidade',
                validator: _validateQuantity,
                money: false,
              );
              final priceField = _pieceNumberField(
                controller: piece.unitPriceController,
                label: 'Preço unitário',
                validator: _validateAmount,
                money: true,
              );
              if (constraints.maxWidth < 360) {
                return Column(
                  children: [
                    quantityField,
                    const SizedBox(height: 14),
                    priceField,
                  ],
                );
              }
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: quantityField),
                  const SizedBox(width: 14),
                  Expanded(child: priceField),
                ],
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _partsAmountSummary() {
    return Container(
      height: 58,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      decoration: BoxDecoration(
        color: Street.asphalt,
        border: Border.all(color: Street.line, width: 1.5),
      ),
      child: Row(
        children: [
          Expanded(child: Text('VALOR DAS PEÇAS', style: Street.label())),
          Text(
            _partsTotal == null ? '—' : _currency.format(_partsTotal),
            style: Street.title(24),
          ),
        ],
      ),
    );
  }

  Widget _pieceNumberField({
    required TextEditingController controller,
    required String label,
    required FormFieldValidator<String> validator,
    required bool money,
  }) {
    return TextFormField(
      controller: controller,
      style: const TextStyle(color: Street.paper, fontSize: 16),
      cursorColor: Street.orange,
      keyboardType: const TextInputType.numberWithOptions(decimal: true),
      decoration: InputDecoration(
        labelText: label,
        suffixText: money ? 'R\$' : null,
      ),
      validator: validator,
      onChanged: (_) => setState(() {}),
    );
  }

  Widget _amountField({
    required TextEditingController controller,
    required String label,
  }) {
    return TextFormField(
      controller: controller,
      style: const TextStyle(color: Street.paper, fontSize: 16),
      cursorColor: Street.orange,
      keyboardType: const TextInputType.numberWithOptions(decimal: true),
      decoration: InputDecoration(labelText: label, suffixText: 'R\$'),
      validator: _validateAmount,
      onChanged: (_) => setState(() {}),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({
    required this.label,
    required this.value,
    this.plate = false,
    this.highlight = false,
    this.last = false,
  });

  final String label;
  final String value;
  final bool plate;
  final bool highlight;
  final bool last;

  @override
  Widget build(BuildContext context) {
    final Widget content;
    if (plate) {
      content = Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        decoration: BoxDecoration(
          border: Border.all(color: Street.paper, width: 1.5),
        ),
        child: Text(value.toUpperCase(), style: Street.title(26, spacing: 2)),
      );
    } else if (highlight) {
      content = Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.schedule_rounded, size: 20, color: Street.orange),
          const SizedBox(width: 10),
          Flexible(child: Text(value, style: Street.title(26, spacing: 1))),
        ],
      );
    } else {
      content = Text(
        value,
        style: const TextStyle(
          color: Street.paper,
          fontSize: 17,
          fontWeight: FontWeight.w600,
        ),
      );
    }

    return Padding(
      padding: EdgeInsets.only(bottom: last ? 0 : 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label.toUpperCase(), style: Street.label(size: 11)),
          const SizedBox(height: 8),
          content,
        ],
      ),
    );
  }
}

class _PieceEntry {
  _PieceEntry({
    String description = '',
    String quantity = '1',
    String unitPrice = '0',
  })  : descriptionController = TextEditingController(text: description),
        quantityController = TextEditingController(text: quantity),
        unitPriceController = TextEditingController(text: unitPrice);

  final TextEditingController descriptionController;
  final TextEditingController quantityController;
  final TextEditingController unitPriceController;

  void dispose() {
    descriptionController.dispose();
    quantityController.dispose();
    unitPriceController.dispose();
  }
}

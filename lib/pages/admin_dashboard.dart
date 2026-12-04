import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:dyno_flow/budgets_page.dart';
import 'package:dyno_flow/pages/pending_users_page.dart';
import 'package:dyno_flow/theme/street_controls.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

class AdminDashboardWidget extends StatelessWidget {
  const AdminDashboardWidget({super.key});

  static const routeName = 'AdminDashboard';
  static const routePath = '/adminDashboard';

  static final _currency = NumberFormat.currency(
    locale: 'pt_BR',
    symbol: 'R\$ ',
    decimalDigits: 2,
  );

  static const _cashFlow = <_CashFlowEntry>[
    _CashFlowEntry(
      date: '27 out, 2026',
      client: 'Rafael Monteiro',
      vehicle: 'BMW 320i 2.0',
      service: 'Stage 2 + downpipe',
      paid: true,
      amount: 4850,
    ),
    _CashFlowEntry(
      date: '27 out, 2026',
      client: 'Camila Duarte',
      vehicle: 'Golf GTI 2.0 TSI',
      service: 'Acerto em dinamômetro',
      paid: true,
      amount: 2200,
    ),
    _CashFlowEntry(
      date: '26 out, 2026',
      client: 'André Carvalho',
      vehicle: 'Civic Si 1.5T',
      service: 'Remap + revisão',
      paid: false,
      amount: 3650,
    ),
    _CashFlowEntry(
      date: '26 out, 2026',
      client: 'Felipe Nogueira',
      vehicle: 'Audi S3 2.0 TFSI',
      service: 'Teste de dinamômetro — 2h',
      paid: true,
      amount: 980,
    ),
    _CashFlowEntry(
      date: '25 out, 2026',
      client: 'Mariana Costa',
      vehicle: 'Mercedes A250',
      service: 'Stage 1 + diagnóstico',
      paid: false,
      amount: 2780,
    ),
    _CashFlowEntry(
      date: '24 out, 2026',
      client: 'Bruno Almeida',
      vehicle: 'Porsche 718 Cayman',
      service: 'Acerto custom + rolo',
      paid: true,
      amount: 5900,
    ),
    _CashFlowEntry(
      date: '23 out, 2026',
      client: 'Lucas Ferreira',
      vehicle: 'Subaru WRX 2.0T',
      service: 'Remap Stage 1',
      paid: true,
      amount: 2450,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Street.asphalt,
      body: Stack(
        children: [
          SafeArea(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final compact = constraints.maxWidth < 700;
                final padding = compact ? 18.0 : 40.0;
                final contentWidth = math.min(
                  constraints.maxWidth - padding * 2,
                  1440.0,
                );

                return SingleChildScrollView(
                  padding: EdgeInsets.fromLTRB(padding, 36, padding, 56),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 1440),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _Header(compact: compact),
                          const SizedBox(height: 44),
                          const _SectionHeading(
                            title: 'Visão financeira',
                            subtitle:
                                'Indicadores consolidados de outubro de 2026',
                          ),
                          const SizedBox(height: 18),
                          _KpiGrid(
                            availableWidth: contentWidth,
                            currency: _currency,
                          ),
                          const SizedBox(height: 44),
                          const _SectionHeading(
                            title: 'Desempenho da receita',
                            subtitle: 'Evolução e composição do faturamento',
                          ),
                          const SizedBox(height: 18),
                          LayoutBuilder(
                            builder: (context, chartConstraints) {
                              final sideBySide =
                                  chartConstraints.maxWidth >= 820;
                              if (sideBySide) {
                                return const Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Expanded(flex: 7, child: _RevenueChart()),
                                    SizedBox(width: 18),
                                    Expanded(flex: 4, child: _RevenueOrigin()),
                                  ],
                                );
                              }
                              return const Column(
                                children: [
                                  _RevenueChart(),
                                  SizedBox(height: 18),
                                  _RevenueOrigin(),
                                ],
                              );
                            },
                          ),
                          const SizedBox(height: 44),
                          const _SectionHeading(
                            title: 'Fluxo de caixa',
                            subtitle: 'Movimentações financeiras da oficina',
                          ),
                          const SizedBox(height: 18),
                          _CashFlowTable(
                            entries: _cashFlow,
                            currency: _currency,
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.compact});

  final bool compact;

  @override
  Widget build(BuildContext context) {
    final brand = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 12, height: 12, color: Street.orange),
        const SizedBox(width: 10),
        Text('DYNO FLOW', style: Street.title(20, spacing: 4)),
      ],
    );
    final heading = Text(
      'PAINEL GERENCIAL',
      style: Street.title(compact ? 46 : 72),
    );
    final subtitle = Text(
      'Gestão da oficina  •  Outubro de 2026',
      style: const TextStyle(color: Street.muted, fontSize: 14),
    );
    final monthTag = Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(border: Border.all(color: Street.line)),
      child: Text('OUT / 2026', style: Street.title(20, spacing: 2)),
    );
    final budgets = _BudgetsButton();

    if (compact) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          brand,
          const SizedBox(height: 18),
          heading,
          const SizedBox(height: 10),
          subtitle,
          const SizedBox(height: 20),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              monthTag,
              budgets,
              const PendingUsersBadgeButton(compact: true),
            ],
          ),
        ],
      );
    }

    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              brand,
              const SizedBox(height: 20),
              heading,
              const SizedBox(height: 12),
              subtitle,
            ],
          ),
        ),
        monthTag,
        const SizedBox(width: 12),
        budgets,
        const SizedBox(width: 12),
        const PendingUsersBadgeButton(),
      ],
    );
  }
}

class _BudgetsButton extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return StreetButton(
      label: 'ORÇAMENTOS',
      trailingIcon: Icons.arrow_forward_rounded,
      kind: StreetButtonKind.primary,
      height: 50,
      fontSize: 20,
      spacing: 2,
      horizontalPadding: 22,
      onPressed: () {
        Navigator.push<void>(
          context,
          MaterialPageRoute<void>(builder: (_) => const BudgetsPage()),
        );
      },
    );
  }
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({
    required this.title,
    required this.subtitle,
  });

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          LayoutBuilder(
            builder: (context, constraints) {
              // Em telas estreitas o título tem prioridade sobre a linha.
              final narrow = constraints.maxWidth < 520;
              return Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Container(width: 12, height: 12, color: Street.orange),
                  const SizedBox(width: 14),
                  // Em telas largas o título tem a largura do texto e a linha
                  // ocupa todo o resto. (Flexible + Expanded dividiriam o
                  // espaço ao meio e a linha pararia antes da borda.)
                  if (narrow)
                    Expanded(
                      child: Text(
                        title.toUpperCase(),
                        style: Street.title(28, spacing: 1),
                      ),
                    )
                  else ...[
                    Text(
                      title.toUpperCase(),
                      style: Street.title(32, spacing: 1),
                    ),
                    const SizedBox(width: 18),
                    Expanded(child: Container(height: 1, color: Street.line)),
                  ],
                ],
              );
            },
          ),
          const SizedBox(height: 8),
          Text(
            subtitle,
            style: const TextStyle(color: Street.muted, fontSize: 13),
          ),
        ],
      ),
    );
  }
}

class _KpiData {
  const _KpiData({
    required this.label,
    required this.value,
    required this.detail,
    this.detailColor = Street.muted,
    this.highlight = false,
  });

  final String label;
  final String value;
  final String detail;
  final Color detailColor;
  final bool highlight;
}

class _KpiGrid extends StatelessWidget {
  const _KpiGrid({required this.availableWidth, required this.currency});

  final double availableWidth;
  final NumberFormat currency;

  @override
  Widget build(BuildContext context) {
    final columns = availableWidth >= 1000
        ? 4
        : availableWidth >= 560
            ? 2
            : 1;
    const spacing = 18.0;
    final cardWidth = columns == 1
        ? availableWidth
        : (availableWidth - (columns - 1) * spacing) / columns;

    final items = [
      _KpiData(
        label: 'Faturamento bruto (mês)',
        value: currency.format(84750),
        detail: '▲ +12,8% vs. mês anterior',
        highlight: true,
      ),
      _KpiData(
        label: 'Lucro líquido estimado',
        value: currency.format(32640),
        detail: 'Margem operacional de 38,5%',
        detailColor: Street.green,
      ),
      _KpiData(
        label: 'Ticket médio por carro',
        value: currency.format(2825),
        detail: '30 veículos atendidos',
      ),
      _KpiData(
        label: 'Orçamentos a receber',
        value: currency.format(12480),
        detail: '4 pagamentos pendentes',
        detailColor: Street.orange,
      ),
    ];

    return Wrap(
      spacing: spacing,
      runSpacing: spacing,
      children: [
        for (final item in items)
          SizedBox(width: cardWidth, child: _KpiCard(data: item)),
      ],
    );
  }
}

class _KpiCard extends StatelessWidget {
  const _KpiCard({required this.data});

  final _KpiData data;

  @override
  Widget build(BuildContext context) {
    final hero = data.highlight;
    final textColor = hero ? Street.asphalt : Street.paper;

    return Container(
      height: 168,
      padding: const EdgeInsets.fromLTRB(22, 20, 22, 20),
      decoration: BoxDecoration(
        color: hero ? Street.orange : Street.panel,
        border: hero
            ? null
            : const Border(
                left: BorderSide(color: Street.orange, width: 4),
                top: BorderSide(color: Street.line),
                right: BorderSide(color: Street.line),
                bottom: BorderSide(color: Street.line),
              ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            data.label.toUpperCase(),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Street.label(
              color:
                  hero ? Street.asphalt.withValues(alpha: 0.7) : Street.muted,
              size: 12,
            ),
          ),
          const Spacer(),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              data.value,
              style: Street.title(54, color: textColor),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            data.detail,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: hero ? Street.asphalt : data.detailColor,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

class _RevenueChart extends StatelessWidget {
  const _RevenueChart();

  @override
  Widget build(BuildContext context) {
    return StreetPanel(
      title: 'Faturamento nos últimos 6 meses',
      subtitle: 'Receita mensal consolidada',
      child: Column(
        children: [
          SizedBox(
            height: 250,
            width: double.infinity,
            child: CustomPaint(
              painter: _RevenueLinePainter(
                values: const [42, 51, 47, 68, 61, 84.75],
                labels: const ['MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT'],
              ),
            ),
          ),
          const SizedBox(height: 14),
          const Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              _LegendMark(color: Street.orange, label: 'Receita total'),
              SizedBox(width: 24),
              _LegendMark(
                color: Street.paper,
                label: 'Meta mensal',
                dashed: true,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _LegendMark extends StatelessWidget {
  const _LegendMark({
    required this.color,
    required this.label,
    this.dashed = false,
  });

  final Color color;
  final String label;
  final bool dashed;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (dashed)
          Row(
            children: [
              for (var i = 0; i < 3; i++) ...[
                Container(width: 5, height: 2, color: color),
                if (i < 2) const SizedBox(width: 3),
              ],
            ],
          )
        else
          Container(width: 18, height: 3, color: color),
        const SizedBox(width: 8),
        Text(
          label.toUpperCase(),
          style: Street.label(size: 11),
        ),
      ],
    );
  }
}

class _RevenueSource {
  const _RevenueSource(this.name, this.percentage, this.color);

  final String name;
  final double percentage;
  final Color color;
}

class _RevenueOrigin extends StatelessWidget {
  const _RevenueOrigin();

  @override
  Widget build(BuildContext context) {
    const sources = [
      _RevenueSource('Remaps', 58, Street.orange),
      _RevenueSource('Teste de dinamômetro', 24, Street.paper),
      _RevenueSource('Diagnósticos', 11, Street.muted),
      _RevenueSource('Outros serviços', 7, Street.orangeDeep),
    ];

    return StreetPanel(
      title: 'Origem da receita',
      subtitle: 'Distribuição do faturamento no mês',
      child: Column(
        children: [
          SizedBox(
            height: 196,
            child: Center(
              child: SizedBox(
                width: 184,
                height: 184,
                child: CustomPaint(
                  painter: _RevenueDonutPainter(
                    values: [for (final s in sources) s.percentage],
                    colors: [for (final s in sources) s.color],
                  ),
                  child: Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text('R\$ 84,7 MIL', style: Street.title(30)),
                        const SizedBox(height: 6),
                        Text('RECEITA TOTAL', style: Street.label(size: 10)),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 6),
          for (final source in sources)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Row(
                children: [
                  Container(width: 10, height: 10, color: source.color),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      source.name,
                      style: const TextStyle(
                        color: Street.muted,
                        fontSize: 13,
                      ),
                    ),
                  ),
                  Text(
                    '${source.percentage.toStringAsFixed(0)}%',
                    style: Street.title(20),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _RevenueLinePainter extends CustomPainter {
  const _RevenueLinePainter({required this.values, required this.labels});

  final List<double> values;
  final List<String> labels;

  @override
  void paint(Canvas canvas, Size size) {
    const left = 60.0;
    const right = 10.0;
    const top = 14.0;
    const bottom = 30.0;
    const maxValue = 100.0;
    final chart = Rect.fromLTRB(
      left,
      top,
      math.max(left + 1, size.width - right),
      math.max(top + 1, size.height - bottom),
    );
    final gridPaint = Paint()
      ..color = Street.line
      ..strokeWidth = 1;

    for (var tick = 0; tick <= 4; tick++) {
      final y = chart.bottom - chart.height * tick / 4;
      canvas.drawLine(Offset(chart.left, y), Offset(chart.right, y), gridPaint);
      _paintLabel(
        canvas,
        'R\$ ${tick * 25}k',
        Offset(0, y - 7),
        Street.muted,
        10,
        left - 8,
        align: TextAlign.right,
      );
    }

    if (values.isEmpty) return;
    final points = List<Offset>.generate(values.length, (index) {
      final x = values.length == 1
          ? chart.center.dx
          : chart.left + chart.width * index / (values.length - 1);
      final normalized = (values[index] / maxValue).clamp(0.0, 1.0);
      return Offset(x, chart.bottom - chart.height * normalized);
    });

    final targetY =
        chart.bottom - chart.height * (68 / maxValue).clamp(0.0, 1.0);
    final targetPaint = Paint()
      ..color = Street.paper.withValues(alpha: 0.5)
      ..strokeWidth = 1.5;
    const dashWidth = 6.0;
    const dashGap = 6.0;
    for (var x = chart.left; x < chart.right; x += dashWidth + dashGap) {
      canvas.drawLine(
        Offset(x, targetY),
        Offset(math.min(x + dashWidth, chart.right), targetY),
        targetPaint,
      );
    }

    // Linha reta entre os pontos: mais "técnica", como um gráfico de dyno.
    final linePath = Path()..moveTo(points.first.dx, points.first.dy);
    for (var index = 1; index < points.length; index++) {
      linePath.lineTo(points[index].dx, points[index].dy);
    }
    final areaPath = Path.from(linePath)
      ..lineTo(points.last.dx, chart.bottom)
      ..lineTo(points.first.dx, chart.bottom)
      ..close();
    canvas.drawPath(
      areaPath,
      Paint()
        ..shader = LinearGradient(
          colors: [
            Street.orange.withValues(alpha: 0.28),
            Street.orange.withValues(alpha: 0.0),
          ],
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
        ).createShader(chart)
        ..style = PaintingStyle.fill,
    );
    canvas.drawPath(
      linePath,
      Paint()
        ..color = Street.orange
        ..strokeWidth = 3
        ..strokeJoin = StrokeJoin.miter
        ..style = PaintingStyle.stroke,
    );
    for (var index = 0; index < points.length; index++) {
      final point = points[index];
      final marker = Rect.fromCenter(center: point, width: 11, height: 11);
      canvas.drawRect(marker, Paint()..color = Street.asphalt);
      canvas.drawRect(
        marker,
        Paint()
          ..color = Street.orange
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.5,
      );
      _paintLabel(
        canvas,
        labels[index],
        Offset(point.dx - 20, chart.bottom + 10),
        Street.muted,
        11,
        40,
        align: TextAlign.center,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _RevenueLinePainter oldDelegate) =>
      oldDelegate.values != values || oldDelegate.labels != labels;
}

class _RevenueDonutPainter extends CustomPainter {
  const _RevenueDonutPainter({required this.values, required this.colors});

  final List<double> values;
  final List<Color> colors;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = math.min(size.width, size.height) / 2 - 8;
    const strokeWidth = 20.0;
    canvas.drawCircle(
      center,
      radius,
      Paint()
        ..color = Street.line
        ..style = PaintingStyle.stroke
        ..strokeWidth = strokeWidth,
    );

    final total = values.fold<double>(0, (sum, value) => sum + value);
    if (total <= 0 || values.length != colors.length) return;
    var startAngle = -math.pi / 2;
    const gap = 0.05;
    for (var index = 0; index < values.length; index++) {
      final sweep = (values[index] / total) * math.pi * 2;
      final visibleSweep = math.max(0.0, sweep - gap);
      canvas.drawArc(
        Rect.fromCircle(center: center, radius: radius),
        startAngle + gap / 2,
        visibleSweep,
        false,
        Paint()
          ..color = colors[index]
          ..style = PaintingStyle.stroke
          ..strokeWidth = strokeWidth
          ..strokeCap = StrokeCap.butt,
      );
      startAngle += sweep;
    }
  }

  @override
  bool shouldRepaint(covariant _RevenueDonutPainter oldDelegate) =>
      oldDelegate.values != values || oldDelegate.colors != colors;
}

class _CashFlowEntry {
  const _CashFlowEntry({
    required this.date,
    required this.client,
    required this.vehicle,
    required this.service,
    required this.paid,
    required this.amount,
  });

  final String date;
  final String client;
  final String vehicle;
  final String service;
  final bool paid;
  final double amount;
}

class _CashFlowTable extends StatelessWidget {
  const _CashFlowTable({required this.entries, required this.currency});

  final List<_CashFlowEntry> entries;
  final NumberFormat currency;

  static const _minWidth = 900.0;

  @override
  Widget build(BuildContext context) {
    return StreetPanel(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          LayoutBuilder(
            builder: (context, constraints) {
              final width = math.max(constraints.maxWidth, _minWidth);
              return SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: SizedBox(
                  width: width,
                  child: Column(
                    children: [
                      Container(
                        color: Street.raised,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 22,
                          vertical: 14,
                        ),
                        child: Row(
                          children: [
                            _cell(12, _head('DATA')),
                            _cell(18, _head('CLIENTE')),
                            _cell(18, _head('VEÍCULO')),
                            _cell(24, _head('SERVIÇO')),
                            _cell(14, _head('STATUS')),
                            _cell(
                              14,
                              _head('VALOR (R\$)', align: TextAlign.right),
                            ),
                          ],
                        ),
                      ),
                      for (var i = 0; i < entries.length; i++)
                        _row(entries[i], showBorder: i != entries.length - 1),
                    ],
                  ),
                ),
              );
            },
          ),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: const BoxDecoration(
              border: Border(top: BorderSide(color: Street.line)),
            ),
            alignment: Alignment.centerRight,
            child: Text(
              '${entries.length} MOVIMENTAÇÕES EXIBIDAS',
              style: Street.label(size: 11),
            ),
          ),
        ],
      ),
    );
  }

  Widget _cell(int flex, Widget child) => Expanded(flex: flex, child: child);

  Widget _head(String label, {TextAlign align = TextAlign.left}) {
    return Text(label, textAlign: align, style: Street.label(size: 11));
  }

  Widget _text(
    String value,
    Color color, {
    TextAlign align = TextAlign.left,
    bool strong = false,
  }) {
    return Text(
      value,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      textAlign: align,
      style: TextStyle(
        color: color,
        fontSize: 14,
        fontWeight: strong ? FontWeight.w700 : FontWeight.w500,
      ),
    );
  }

  Widget _row(_CashFlowEntry entry, {required bool showBorder}) {
    final statusColor = entry.paid ? Street.green : Street.orange;
    return _HoverRow(
      showBorder: showBorder,
      child: Row(
        children: [
          _cell(12, _text(entry.date, Street.muted)),
          _cell(18, _text(entry.client, Street.paper, strong: true)),
          _cell(18, _text(entry.vehicle, Street.paper)),
          _cell(24, _text(entry.service, Street.muted)),
          _cell(
            14,
            Align(
              alignment: Alignment.centerLeft,
              child: StatusTag(
                label: entry.paid ? 'Pago' : 'Pendente',
                color: statusColor,
              ),
            ),
          ),
          _cell(
            14,
            Text(
              currency.format(entry.amount),
              textAlign: TextAlign.right,
              style: Street.title(22),
            ),
          ),
        ],
      ),
    );
  }
}

/// Linha da tabela que acende ao passar o mouse, ajuda a acompanhar a leitura.
class _HoverRow extends StatefulWidget {
  const _HoverRow({required this.child, required this.showBorder});

  final Widget child;
  final bool showBorder;

  @override
  State<_HoverRow> createState() => _HoverRowState();
}

class _HoverRowState extends State<_HoverRow> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 110),
        padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 16),
        decoration: BoxDecoration(
          color: _hovered ? Street.raised : Colors.transparent,
          border: Border(
            left: BorderSide(
              color: _hovered ? Street.orange : Colors.transparent,
              width: 3,
            ),
            bottom: widget.showBorder
                ? const BorderSide(color: Street.line)
                : BorderSide.none,
          ),
        ),
        child: widget.child,
      ),
    );
  }
}

void _paintLabel(
  Canvas canvas,
  String text,
  Offset offset,
  Color color,
  double fontSize,
  double width, {
  TextAlign align = TextAlign.left,
}) {
  final painter = TextPainter(
    text: TextSpan(
      text: text,
      style: TextStyle(
        color: color,
        fontSize: fontSize,
        fontWeight: FontWeight.w600,
        letterSpacing: 0.6,
      ),
    ),
    textDirection: ui.TextDirection.ltr,
    textAlign: align,
    maxLines: 1,
  )..layout(minWidth: width, maxWidth: width);
  painter.paint(canvas, offset);
}

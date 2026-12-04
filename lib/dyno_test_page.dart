import 'dart:async';
import 'dart:convert';

import 'package:file_picker/file_picker.dart';
import 'package:dyno_flow/theme/street_controls.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:dyno_flow/flutter_flow/flutter_flow_util.dart';
import 'package:dyno_flow/pages/dyno_history_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

typedef _DynoReading = ({int rpm, double torque, double power});
typedef _DynoImport = ({
  List<_DynoReading> readings,
  String? vehicle,
  String? plate,
});

class DynoTestPage extends StatefulWidget {
  const DynoTestPage({super.key, this.previewMode = false});

  final bool previewMode;

  @override
  State<DynoTestPage> createState() => _DynoTestPageState();
}

class _DynoTestPageState extends State<DynoTestPage> {
  static const _maxRpm = 8000;
  static const _rpmStep = 220;

  Timer? _testTimer;
  int _rpm = 0;
  double _torque = 0;
  double _power = 0;
  bool _isRunning = false;
  bool _isImporting = false;
  bool _showExactMetrics = false;
  String? _importedFileName;
  String? _vehicle;
  String? _plate;
  List<_DynoReading> _chartReadings = [];
  List<_DynoReading> _chartScaleReadings = [];

  void _startTest() {
    if (_isRunning || _isImporting) return;

    _testTimer?.cancel();
    setState(() {
      _rpm = 0;
      _torque = 0;
      _power = 0;
      _isRunning = true;
      _showExactMetrics = false;
      _importedFileName = null;
      _vehicle = null;
      _plate = null;
      _chartReadings = [];
      _chartScaleReadings = [];
    });

    _testTimer = Timer.periodic(const Duration(milliseconds: 100), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }

      setState(() {
        _rpm = (_rpm + _rpmStep).clamp(0, _maxRpm);
        final progress = _rpm / _maxRpm;
        _torque = 12 + progress * 23;
        _power = _torque * _rpm / 716.2;
        _chartReadings = [
          ..._chartReadings,
          (rpm: _rpm, torque: _torque, power: _power),
        ];

        if (_rpm >= _maxRpm) {
          _isRunning = false;
          timer.cancel();
        }
      });
    });
  }

  Future<void> _importDynoData() async {
    if (_isImporting || _isRunning) return;

    setState(() => _isImporting = true);
    try {
      final result = await FilePicker.pickFiles(
        dialogTitle: 'Selecionar arquivo de dados do dinamômetro',
        type: FileType.custom,
        allowedExtensions: const ['csv', 'txt'],
        allowMultiple: false,
        withData: true,
      );

      if (!mounted || result == null) return;

      final file = result.files.single;
      final importedData = _parseDynoData(_readSelectedFileAsText(file));
      final readings = importedData.readings;
      final peakRpm = readings
          .map((reading) => reading.rpm)
          .reduce((current, next) => current > next ? current : next);
      final peakTorque = readings
          .map((reading) => reading.torque)
          .reduce((current, next) => current > next ? current : next);
      final peakPower = readings
          .map((reading) => reading.power)
          .reduce((current, next) => current > next ? current : next);

      _testTimer?.cancel();
      setState(() {
        _rpm = 0;
        _torque = 0;
        _power = 0;
        _isRunning = true;
        _showExactMetrics = true;
        _importedFileName = file.name;
        _vehicle = importedData.vehicle;
        _plate = importedData.plate;
        _chartReadings = [];
        _chartScaleReadings = readings;
      });
      _showMessage('Reproduzindo os dados de ${file.name}.');

      var readingIndex = 0;
      _testTimer = Timer.periodic(const Duration(milliseconds: 75), (timer) {
        if (!mounted) {
          timer.cancel();
          return;
        }

        if (readingIndex >= readings.length) {
          timer.cancel();
          return;
        }

        final reading = readings[readingIndex++];
        final testFinished = readingIndex == readings.length;
        setState(() {
          _rpm = reading.rpm;
          _torque = reading.torque;
          _power = reading.power;
          _chartReadings = [..._chartReadings, reading];

          if (testFinished) {
            _rpm = peakRpm;
            _torque = peakTorque;
            _power = peakPower;
            _isRunning = false;
            timer.cancel();
          }
        });

        if (testFinished) {
          final vehicle = _vehicle?.trim();
          final plate = _plate?.trim();
          DynoHistoryStore.add(
            DynoHistoryItem(
              vehicle: vehicle == null || vehicle.isEmpty
                  ? 'Veículo não identificado'
                  : vehicle,
              plate: plate == null || plate.isEmpty ? 'Não informada' : plate,
              maxPower: peakPower,
              maxTorque: peakTorque,
              peakRpm: peakRpm,
              testedAt: DateTime.now(),
            ),
          );
          showSnackbar(context, 'Teste salvo no histórico com sucesso!');
        }
      });
    } on FormatException catch (error) {
      if (mounted) {
        _showMessage('Não foi possível importar os dados: ${error.message}');
      }
    } on PlatformException catch (error) {
      if (mounted) {
        _showMessage(
          'Falha ao abrir o arquivo: ${error.message ?? error.code}',
        );
      }
    } on MissingPluginException catch (error) {
      if (mounted) {
        _showMessage('Seletor de arquivos indisponível: ${error.message}');
      }
    } finally {
      if (mounted) setState(() => _isImporting = false);
    }
  }

  String _readSelectedFileAsText(PlatformFile file) {
    final bytes = file.bytes;
    if (bytes == null || bytes.isEmpty) {
      throw const FormatException(
        'O arquivo está vazio ou não pôde ser lido.',
      );
    }

    try {
      return utf8.decode(bytes).replaceFirst('\uFEFF', '');
    } on FormatException {
      return latin1.decode(bytes).replaceFirst('\uFEFF', '');
    }
  }

  _DynoImport _parseDynoData(String content) {
    final readings = <_DynoReading>[];
    final lines = content.replaceFirst('\uFEFF', '').split(RegExp(r'\r\n?|\n'));
    String? vehicle;
    String? plate;
    var rpmColumn = 1;
    var torqueColumn = 2;
    var powerColumn = 5;

    for (var lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      final line = lines[lineIndex].trim();
      if (line.isEmpty || line.startsWith('#')) continue;

      final vehicleLineMatch = RegExp(
        r'^marca(?:\s*[:=]\s*|\s+)(.+?)\s*$',
        caseSensitive: false,
      ).firstMatch(line);
      final plateLineMatch = RegExp(
        r'^placa(?:\s*[:=]\s*|\s+)([A-Za-z0-9-]+)\s*$',
        caseSensitive: false,
      ).firstMatch(line);
      if (vehicleLineMatch != null) {
        vehicle ??= vehicleLineMatch.group(1)?.trim();
      }
      if (plateLineMatch != null) {
        plate ??= plateLineMatch.group(1)?.trim();
      }

      final header = _parseVehicleHeader(line);
      vehicle ??= header.vehicle;
      plate ??= header.plate;

      final fields = _splitMotorArtRow(line);
      final normalizedFields =
          fields.map(_normalizeHeaderField).toList(growable: false);
      final detectedRpm = _findColumn(normalizedFields, const ['RPM']);
      final detectedTorque =
          _findColumn(normalizedFields, const ['TORR', 'TORQUE']);
      final detectedPower =
          _findColumn(normalizedFields, const ['POTC', 'POWER']);
      if (detectedRpm != null &&
          detectedTorque != null &&
          detectedPower != null) {
        rpmColumn = detectedRpm;
        torqueColumn = detectedTorque;
        powerColumn = detectedPower;
        continue;
      }

      if (fields.length <=
          [rpmColumn, torqueColumn, powerColumn]
              .reduce((a, b) => a > b ? a : b)) {
        continue;
      }

      final rpm = _tryParseNumber(fields[rpmColumn]);
      final torque = _tryParseNumber(fields[torqueColumn]);
      final power = _tryParseNumber(fields[powerColumn]);
      if (rpm == null || torque == null || power == null) continue;
      if (rpm < 0 || torque < 0 || power < 0) {
        throw FormatException('Valores negativos na linha ${lineIndex + 1}.');
      }

      readings.add((rpm: rpm.round(), torque: torque, power: power));
    }

    if (readings.isEmpty) {
      throw const FormatException(
        'Nenhuma linha válida com RPM, TOR R e POT C foi encontrada.',
      );
    }

    return (readings: readings, vehicle: vehicle, plate: plate);
  }

  ({String? vehicle, String? plate}) _parseVehicleHeader(String line) {
    final plateMatch =
        RegExp(r'\bplaca\s*[:=]\s*([A-Za-z0-9-]+)', caseSensitive: false)
            .firstMatch(line);
    final labeledVehicleMatch = RegExp(
      r'\b(?:marca|ve[ií]culo)\s*(?:[:=]\s*|\s+)(.+?)(?=\s*[,;\t|]\s*|\s+-\s*placa\b|$)',
      caseSensitive: false,
    ).firstMatch(line);
    final vehicleBeforePlateMatch = RegExp(
      r'^\s*(.+?)\s*[-|]\s*placa\s*[:=]',
      caseSensitive: false,
    ).firstMatch(line);

    final rawVehicle =
        labeledVehicleMatch?.group(1) ?? vehicleBeforePlateMatch?.group(1);
    final parsedVehicle = rawVehicle
        ?.replaceFirst(
          RegExp(r'^(?:marca|ve[ií]culo)\s*[:=]?\s*', caseSensitive: false),
          '',
        )
        .replaceFirst(
          RegExp(r'\s*[-|]\s*placa.*$', caseSensitive: false),
          '',
        )
        .trim();

    return (
      vehicle:
          parsedVehicle == null || parsedVehicle.isEmpty ? null : parsedVehicle,
      plate: plateMatch?.group(1)?.trim(),
    );
  }

  List<String> _splitMotorArtRow(String line) {
    for (final delimiter in const ['\t', ';', ',']) {
      final fields = _splitDelimitedLine(line, delimiter);
      if (fields.length > 1) return fields;
    }
    return line.split(RegExp(r'\s+'));
  }

  List<String> _splitDelimitedLine(String line, String delimiter) {
    final fields = <String>[];
    final field = StringBuffer();
    var inQuotes = false;

    for (var index = 0; index < line.length; index++) {
      final character = line[index];
      if (character == '"') {
        if (inQuotes && index + 1 < line.length && line[index + 1] == '"') {
          field.write('"');
          index++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (character == delimiter && !inQuotes) {
        fields.add(field.toString().trim());
        field.clear();
      } else {
        field.write(character);
      }
    }

    if (inQuotes) {
      throw const FormatException('Há aspas sem fechamento no arquivo.');
    }
    fields.add(field.toString().trim());
    return fields;
  }

  String _normalizeHeaderField(String field) {
    return field.toUpperCase().replaceAll(RegExp(r'[^A-Z0-9]'), '');
  }

  int? _findColumn(List<String> fields, List<String> labels) {
    for (var index = 0; index < fields.length; index++) {
      if (labels.any(fields[index].contains)) return index;
    }
    return null;
  }

  double? _tryParseNumber(String value) {
    var normalized = value.trim().replaceAll(RegExp(r'[^0-9,.\-+]'), '');
    if (normalized.isEmpty) return null;

    if (normalized.contains(',') && normalized.contains('.')) {
      if (normalized.lastIndexOf(',') > normalized.lastIndexOf('.')) {
        normalized = normalized.replaceAll('.', '').replaceAll(',', '.');
      } else {
        normalized = normalized.replaceAll(',', '');
      }
    } else {
      normalized = normalized.replaceAll(',', '.');
    }

    final number = double.tryParse(normalized);
    return number != null && number.isFinite ? number : null;
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  void _goBack() {
    final navigator = Navigator.of(context);
    if (navigator.canPop()) {
      navigator.pop();
    }
  }

  @override
  void dispose() {
    _testTimer?.cancel();
    super.dispose();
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
              final wide = constraints.maxWidth >= 1000;
              final padding = compact ? 18.0 : 40.0;

              final metrics = [
                _MetricCard(
                  title: 'RPM',
                  value: _rpm.toString(),
                  unit: 'rpm',
                  color: Street.paper,
                  progress: _rpm / _maxRpm,
                ),
                _MetricCard(
                  title: 'TORQUE',
                  value: _showExactMetrics
                      ? _torque.toString()
                      : _torque.toStringAsFixed(1),
                  unit: 'Kgf.m',
                  color: Street.paper,
                  progress: _torque / 35,
                ),
                _MetricCard(
                  title: 'POTÊNCIA',
                  value: _showExactMetrics
                      ? _power.toString()
                      : _power.toStringAsFixed(1),
                  unit: 'CV',
                  color: Street.orange,
                  progress: _power / (_maxRpm * 35 / 716.2),
                ),
              ];

              final startButton = StreetButton(
                label: _isRunning ? 'TESTANDO...' : 'INICIAR TESTE',
                icon: _isRunning
                    ? Icons.more_horiz_rounded
                    : Icons.play_arrow_rounded,
                kind: StreetButtonKind.primary,
                expand: true,
                height: 72,
                fontSize: 28,
                spacing: 4,
                onPressed: _isRunning || _isImporting ? null : _startTest,
              );
              final importButton = widget.previewMode
                  ? null
                  : StreetButton(
                      label: 'IMPORTAR DADOS DO DYNO',
                      icon: Icons.file_open_rounded,
                      kind: StreetButtonKind.accent,
                      expand: true,
                      height: 72,
                      fontSize: 20,
                      spacing: 2,
                      loading: _isImporting,
                      onPressed:
                          _isImporting || _isRunning ? null : _importDynoData,
                    );

              return SingleChildScrollView(
                padding: EdgeInsets.fromLTRB(padding, 28, padding, 48),
                child: Center(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 1240),
                    child: SizedBox(
                      width: double.infinity,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          StreetButton(
                            label: widget.previewMode
                                ? 'SAIR DA PRÉVIA'
                                : 'VOLTAR AO PAINEL',
                            icon: Icons.arrow_back_rounded,
                            height: 46,
                            horizontalPadding: 16,
                            onPressed: _goBack,
                          ),
                          const SizedBox(height: 28),
                          _buildHeader(compact),
                          const SizedBox(height: 28),
                          if (wide)
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                for (var i = 0; i < metrics.length; i++) ...[
                                  if (i > 0) const SizedBox(width: 16),
                                  Expanded(child: metrics[i]),
                                ],
                              ],
                            )
                          else
                            Column(
                              children: [
                                for (var i = 0; i < metrics.length; i++) ...[
                                  if (i > 0) const SizedBox(height: 16),
                                  metrics[i],
                                ],
                              ],
                            ),
                          const SizedBox(height: 16),
                          _DynoChart(
                            readings: _chartReadings,
                            scaleReadings: _chartScaleReadings,
                          ),
                          const SizedBox(height: 24),
                          if (importButton == null)
                            startButton
                          else if (wide)
                            Row(
                              children: [
                                Expanded(flex: 2, child: startButton),
                                const SizedBox(width: 16),
                                Expanded(child: importButton),
                              ],
                            )
                          else ...[
                            startButton,
                            const SizedBox(height: 12),
                            importButton,
                          ],
                          if (_importedFileName != null) ...[
                            const SizedBox(height: 14),
                            Text(
                              'Picos registrados em $_importedFileName',
                              style: const TextStyle(
                                color: Street.muted,
                                fontSize: 13,
                              ),
                            ),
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
        Text('TESTE DE DINAMÔMETRO', style: Street.title(compact ? 40 : 64)),
        const SizedBox(height: 12),
        Text(
          _isRunning ? 'TESTE EM ANDAMENTO' : 'PAINEL DE TESTE',
          style: Street.label(
            color: _isRunning ? Street.orange : Street.muted,
            size: 13,
          ),
        ),
        if (_vehicle != null || _plate != null) ...[
          const SizedBox(height: 6),
          Text(
            [
              if (_vehicle != null) _vehicle!,
              if (_plate != null) 'Placa: $_plate',
            ].join(' - '),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: Street.paper, fontSize: 14),
          ),
        ],
      ],
    );
  }
}

class _DynoChart extends StatelessWidget {
  const _DynoChart({
    required this.readings,
    required this.scaleReadings,
  });

  final List<_DynoReading> readings;
  final List<_DynoReading> scaleReadings;

  @override
  Widget build(BuildContext context) {
    return StreetPanel(
      title: 'Curva do dinamômetro',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: double.infinity,
            height: 260,
            child: CustomPaint(
              size: const Size(double.infinity, 260),
              painter: _DynoChartPainter(
                readings: readings,
                scaleReadings: scaleReadings,
                powerColor: Street.orange,
                torqueColor: Street.paper,
                labelColor: Street.muted,
                gridColor: Street.line,
              ),
            ),
          ),
          const SizedBox(height: 14),
          const Wrap(
            spacing: 24,
            runSpacing: 8,
            children: [
              _ChartLegend(color: Street.orange, label: 'Potência (CV)'),
              _ChartLegend(color: Street.paper, label: 'Torque (Kgm)'),
            ],
          ),
        ],
      ),
    );
  }
}

class _DynoChartPainter extends CustomPainter {
  const _DynoChartPainter({
    required this.readings,
    required this.scaleReadings,
    required this.powerColor,
    required this.torqueColor,
    required this.labelColor,
    required this.gridColor,
  });

  final List<_DynoReading> readings;
  final List<_DynoReading> scaleReadings;
  final Color powerColor;
  final Color torqueColor;
  final Color labelColor;
  final Color gridColor;

  @override
  void paint(Canvas canvas, Size size) {
    const leftInset = 44.0;
    const rightInset = 8.0;
    const topInset = 8.0;
    const bottomInset = 24.0;
    final plot = Rect.fromLTRB(
      leftInset,
      topInset,
      size.width - rightInset,
      size.height - bottomInset,
    );
    if (plot.width <= 0 || plot.height <= 0) return;

    final gridPaint = Paint()
      ..color = gridColor
      ..strokeWidth = 1;
    final axisPaint = Paint()
      ..color = labelColor.withValues(alpha: 0.5)
      ..strokeWidth = 1;
    const divisions = 4;

    for (var division = 0; division <= divisions; division++) {
      final y = plot.top + plot.height * division / divisions;
      canvas.drawLine(
        Offset(plot.left, y),
        Offset(plot.right, y),
        division == divisions ? axisPaint : gridPaint,
      );
    }

    final xValues = scaleReadings.isEmpty ? readings : scaleReadings;
    final minRpm = _minOf(xValues.map((reading) => reading.rpm.toDouble()));
    final maxRpm = _maxOf(xValues.map((reading) => reading.rpm.toDouble()));
    final rpmRange = (maxRpm - minRpm).abs() < 1 ? 1.0 : maxRpm - minRpm;

    for (var division = 0; division <= divisions; division++) {
      final x = plot.left + plot.width * division / divisions;
      canvas.drawLine(
        Offset(x, plot.top),
        Offset(x, plot.bottom),
        division == 0 ? axisPaint : gridPaint,
      );
      // Sem dados a escala do RPM não tem sentido, então não mostra números.
      if (xValues.isNotEmpty) {
        _drawLabel(
          canvas,
          '${(minRpm + rpmRange * division / divisions).round()}',
          Offset(x, plot.bottom + 5),
          labelColor,
          centered: true,
        );
      }
    }

    if (readings.isEmpty) {
      _drawLabel(
        canvas,
        'Aguardando dados do dinamômetro',
        plot.center,
        labelColor,
        centered: true,
      );
      return;
    }

    final powerMax = _maxOf(xValues.map((reading) => reading.power));
    final torqueMax = _maxOf(xValues.map((reading) => reading.torque));
    _drawSeries(
      canvas: canvas,
      plot: plot,
      readings: readings,
      valueOf: (reading) => reading.power,
      minRpm: minRpm,
      rpmRange: rpmRange,
      maxValue: powerMax,
      color: powerColor,
    );
    _drawSeries(
      canvas: canvas,
      plot: plot,
      readings: readings,
      valueOf: (reading) => reading.torque,
      minRpm: minRpm,
      rpmRange: rpmRange,
      maxValue: torqueMax,
      color: torqueColor,
    );
  }

  double _minOf(Iterable<double> values) {
    var result = double.infinity;
    for (final value in values) {
      if (value < result) result = value;
    }
    return result.isFinite ? result : 0;
  }

  double _maxOf(Iterable<double> values) {
    var result = 0.0;
    for (final value in values) {
      if (value > result) result = value;
    }
    return result > 0 ? result * 1.05 : 1;
  }

  void _drawSeries({
    required Canvas canvas,
    required Rect plot,
    required List<_DynoReading> readings,
    required double Function(_DynoReading) valueOf,
    required double minRpm,
    required double rpmRange,
    required double maxValue,
    required Color color,
  }) {
    if (readings.isEmpty) return;

    final path = Path();
    Offset? lastPoint;
    for (var index = 0; index < readings.length; index++) {
      final reading = readings[index];
      final xProgress = _clampUnit((reading.rpm - minRpm) / rpmRange);
      final yProgress = _clampUnit(valueOf(reading) / maxValue);
      final point = Offset(
        plot.left + plot.width * xProgress,
        plot.bottom - plot.height * yProgress,
      );
      if (index == 0) {
        path.moveTo(point.dx, point.dy);
      } else {
        path.lineTo(point.dx, point.dy);
      }
      lastPoint = point;
    }

    final linePaint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3
      ..strokeJoin = StrokeJoin.miter;
    canvas.drawPath(path, linePaint);
    if (lastPoint != null) {
      canvas.drawRect(
        Rect.fromCenter(center: lastPoint, width: 9, height: 9),
        Paint()..color = color,
      );
    }
  }

  double _clampUnit(double value) {
    if (value <= 0) return 0;
    if (value >= 1) return 1;
    return value;
  }

  void _drawLabel(
    Canvas canvas,
    String label,
    Offset position,
    Color color, {
    bool centered = false,
  }) {
    final textPainter = TextPainter(
      text: TextSpan(
        text: label,
        style: TextStyle(
          color: color,
          fontSize: label == 'Aguardando dados do dinamômetro' ? 12 : 10,
          fontWeight: FontWeight.w600,
        ),
      ),
      textDirection: TextDirection.ltr,
      maxLines: 1,
    )..layout(maxWidth: 220);
    textPainter.paint(
      canvas,
      centered
          ? Offset(
              position.dx - textPainter.width / 2,
              position.dy - textPainter.height / 2,
            )
          : position,
    );
  }

  @override
  bool shouldRepaint(covariant _DynoChartPainter oldDelegate) {
    return !identical(readings, oldDelegate.readings) ||
        !identical(scaleReadings, oldDelegate.scaleReadings) ||
        powerColor != oldDelegate.powerColor ||
        torqueColor != oldDelegate.torqueColor ||
        labelColor != oldDelegate.labelColor ||
        gridColor != oldDelegate.gridColor;
  }
}

class _ChartLegend extends StatelessWidget {
  const _ChartLegend({required this.color, required this.label});

  final Color color;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 18, height: 3, color: color),
        const SizedBox(width: 8),
        Text(label.toUpperCase(), style: Street.label()),
      ],
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({
    required this.title,
    required this.value,
    required this.unit,
    required this.color,
    required this.progress,
  });

  final String title;
  final String value;
  final String unit;
  final Color color;
  final double progress;

  @override
  Widget build(BuildContext context) {
    final boundedProgress =
        progress <= 0 ? 0.0 : (progress >= 1 ? 1.0 : progress);

    return Container(
      padding: const EdgeInsets.fromLTRB(22, 20, 22, 22),
      decoration: BoxDecoration(
        color: Street.panel,
        border: Border(
          left: BorderSide(color: color, width: 4),
          top: const BorderSide(color: Street.line),
          right: const BorderSide(color: Street.line),
          bottom: const BorderSide(color: Street.line),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: Street.label(size: 12)),
          const SizedBox(height: 12),
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Expanded(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(value, style: Street.title(64, color: color)),
                ),
              ),
              const SizedBox(width: 8),
              Text(unit.toUpperCase(), style: Street.label(size: 12)),
            ],
          ),
          const SizedBox(height: 16),
          Stack(
            children: [
              Container(height: 6, color: Street.line),
              FractionallySizedBox(
                widthFactor: boundedProgress,
                child: Container(height: 6, color: color),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

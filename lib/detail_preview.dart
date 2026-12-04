import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/pages/operator_detail.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// Prévia do detalhe da ordem com dados fictícios, só em debug.
/// Não usa Firebase: nada é lido nem gravado.
///
/// flutter run -d chrome -t lib/detail_preview.dart --no-pub
void main() {
  if (!kDebugMode) {
    throw StateError('A prévia do detalhe só pode ser executada em debug.');
  }

  runApp(
    MaterialApp(
      title: 'Prévia do detalhe da ordem',
      theme: ThemeData(useMaterial3: true, brightness: Brightness.dark),
      home: OperatorDetailWidget(previewData: _fakeOrder),
      debugShowCheckedModeBanner: false,
    ),
  );
}

final Map<String, dynamic> _fakeOrder = {
  'status': 'pendente',
  'nomeCliente': 'Cliente de exemplo',
  'modeloCarro': 'Hatch 1.0 turbo',
  'placa': 'ABC1D23',
  'tipoCombustivel': 'Gasolina',
  'servicoExecutar': 'Teste de dinamômetro + acerto de mapa',
  'dataAgendamento': Timestamp.fromDate(DateTime(2026, 12, 4, 14, 30)),
  'valorMaoDeObra': 450,
  'pecasUtilizadas': [
    {
      'descricao': 'Filtro de ar esportivo',
      'quantidade': 1,
      'valorUnitario': 280
    },
    {'descricao': 'Vela de ignição', 'quantidade': 4, 'valorUnitario': 55.5},
  ],
};

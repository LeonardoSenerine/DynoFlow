import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/firebase_options.dart';
import 'package:dyno_flow/pages/operator_home.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// Prévia da home do operador com dados fictícios, só em debug.
/// Não consulta o Firestore e nunca conecta ao Firebase de produção.
///
/// flutter run -d chrome -t lib/operator_preview.dart --no-pub
Future<void> main() async {
  if (!kDebugMode) {
    throw StateError('A prévia do operador só pode ser executada em debug.');
  }

  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.emulatorWeb);

  runApp(
    MaterialApp(
      title: 'Prévia do operador',
      theme: ThemeData(useMaterial3: true, brightness: Brightness.dark),
      home: OperatorHomeWidget(previewOrders: _fakeOrders),
      debugShowCheckedModeBanner: false,
    ),
  );
}

final List<Map<String, dynamic>> _fakeOrders = [
  {
    'status': 'pendente',
    'nomeCliente': 'Cliente de exemplo',
    'modeloCarro': 'Hatch 1.0 turbo',
    'placa': 'ABC1D23',
    'tipoCombustivel': 'Gasolina',
    'servicoExecutar': 'Teste de dinamômetro + acerto de mapa',
    'dataAgendamento': Timestamp.fromDate(DateTime(2026, 12, 4, 14, 30)),
  },
  {
    'status': 'pendente',
    'nomeCliente': 'Segundo cliente',
    'modeloCarro': 'Sedan 2.0 aspirado',
    'placa': 'XYZ9K87',
    'tipoCombustivel': 'Etanol',
    'servicoExecutar': 'Medição de potência',
    'dataAgendamento': Timestamp.fromDate(DateTime(2026, 12, 5, 9, 0)),
  },
  {
    'status': 'pendente',
    'nomeCliente': 'Terceiro cliente',
    'modeloCarro': 'Cupê 3.0 biturbo',
    'placa': 'QWE4R56',
    'tipoCombustivel': 'Gasolina aditivada',
    'servicoExecutar': 'Remap stage 2',
    'dataAgendamento': Timestamp.fromDate(DateTime(2026, 12, 7, 16, 15)),
  },
  {
    'status': 'aprovado',
    'nomeCliente': 'Cliente aprovado',
    'modeloCarro': 'Pickup 2.8 diesel',
    'placa': 'JKL2M34',
    'tipoCombustivel': 'Diesel',
    'servicoExecutar': 'Teste de dinamômetro',
    'dataAgendamento': Timestamp.fromDate(DateTime(2026, 12, 2, 11, 0)),
  },
  {
    'status': 'recusado',
    'nomeCliente': 'Cliente recusado',
    'modeloCarro': 'Esportivo 2.5',
    'placa': 'MNO7P89',
    'tipoCombustivel': 'Gasolina',
    'servicoExecutar': 'Revisão completa',
    'dataAgendamento': Timestamp.fromDate(DateTime(2026, 11, 28, 15, 0)),
  },
];

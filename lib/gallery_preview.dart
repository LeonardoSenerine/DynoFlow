import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/budgets_page.dart';
import 'package:dyno_flow/dyno_test_page.dart';
import 'package:dyno_flow/firebase_options.dart';
import 'package:dyno_flow/pages/dyno_history_page.dart';
import 'package:dyno_flow/pages/pending_users_page.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:dyno_flow/pages/admin_dashboard.dart';
import 'package:dyno_flow/pages/client_appointment.dart';
import 'package:dyno_flow/pages/login_screen.dart';
import 'package:dyno_flow/pages/operator_detail.dart';
import 'package:dyno_flow/pages/operator_home.dart';
import 'package:dyno_flow/pages/register_screen.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// Galeria de prévia com todas as telas redesenhadas, só em debug.
/// Usa dados fictícios e o emulador local: nunca toca o Firebase de produção.
///
/// flutter run -d chrome -t lib/gallery_preview.dart --no-pub
///   #/login  #/register  #/client  #/operator  #/detail  #/admin
Future<void> main() async {
  if (!kDebugMode) {
    throw StateError('A galeria só pode ser executada em debug.');
  }

  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.emulatorWeb);
  FirebaseFirestore.instance.useFirestoreEmulator('127.0.0.1', 8080);

  runApp(
    MaterialApp(
      title: 'Galeria de telas',
      theme: Street.formTheme(ThemeData(useMaterial3: true)),
      initialRoute: '/login',
      routes: {
        '/pending': (_) => PendingUsersPage(previewUsers: _pendingUsers),
        '/budgets': (_) => BudgetsPage(previewBudgets: _budgets),
        '/history': (_) => DynoHistoryPage(previewEntries: _history),
        '/dyno': (_) => const DynoTestPage(previewMode: true),
        '/login': (_) => const LoginScreenWidget(),
        '/register': (_) => const RegisterScreenWidget(),
        '/client': (_) => const ClientAppointmentWidget(),
        '/operator': (_) => OperatorHomeWidget(previewOrders: _orders),
        '/detail': (_) => OperatorDetailWidget(previewData: _orders.first),
        '/admin': (_) => const AdminDashboardWidget(),
      },
      debugShowCheckedModeBanner: false,
    ),
  );
}

final List<Map<String, dynamic>> _pendingUsers = [
  {
    'display_name': 'Pessoa de exemplo',
    'email': 'pessoa@exemplo.com',
    'phone_number': '(11) 99999-0000',
    'role': 'cliente',
    'vehicle_plate': 'ABC1D23',
    'created_time': Timestamp.fromDate(DateTime(2026, 11, 30, 10, 20)),
  },
  {
    'display_name': 'Outra pessoa',
    'email': 'outra@exemplo.com',
    'phone_number': '(11) 98888-1111',
    'role': 'operador',
    'created_time': Timestamp.fromDate(DateTime(2026, 12, 1, 16, 5)),
  },
];

final List<Map<String, dynamic>> _budgets = [
  {
    'client': 'Cliente de exemplo',
    'vehicle': 'Hatch 1.0 turbo',
    'service': 'Remap stage 1',
    'labor': '450',
    'status': 'awaitingValues',
  },
  {
    'client': 'Segundo cliente',
    'vehicle': 'Sedan 2.0 aspirado',
    'service': 'Teste de dinamômetro + acerto',
    'labor': '980',
    'status': 'waitingClient',
  },
  {
    'client': 'Terceiro cliente',
    'vehicle': 'Pickup 2.8 diesel',
    'service': 'Diagnóstico completo',
    'labor': '320',
    'status': 'approved',
  },
];

final List<DynoHistoryItem> _history = [
  DynoHistoryItem(
    vehicle: 'Hatch 1.0 turbo',
    plate: 'ABC1D23',
    maxPower: 274.9,
    maxTorque: 83.1,
    peakRpm: 5900,
    testedAt: DateTime(2026, 10, 28, 14, 35),
  ),
  DynoHistoryItem(
    vehicle: 'Sedan 2.0 aspirado',
    plate: 'XYZ4E56',
    maxPower: 182.4,
    maxTorque: 24.7,
    peakRpm: 6400,
    testedAt: DateTime(2026, 10, 24, 9, 10),
  ),
];

final List<Map<String, dynamic>> _orders = [
  {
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
        'valorUnitario': 280,
      },
      {'descricao': 'Vela de ignição', 'quantidade': 4, 'valorUnitario': 55.5},
    ],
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
    'status': 'aprovado',
    'nomeCliente': 'Cliente aprovado',
    'modeloCarro': 'Pickup 2.8 diesel',
    'placa': 'JKL2M34',
    'tipoCombustivel': 'Diesel',
    'servicoExecutar': 'Teste de dinamômetro',
    'dataAgendamento': Timestamp.fromDate(DateTime(2026, 12, 2, 11, 0)),
  },
];

import 'package:dyno_flow/pages/client_appointment.dart';
import 'package:dyno_flow/pages/register_screen.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// Prévia do cadastro e do agendamento do cliente, só em debug.
/// Não inicializa o Firebase: ver as telas é seguro, mas enviar os
/// formulários não funciona aqui.
///
/// flutter run -d chrome -t lib/forms_preview.dart --no-pub
///   #/register  → cadastro (padrão)
///   #/client    → agendamento do cliente
void main() {
  if (!kDebugMode) {
    throw StateError(
        'A prévia dos formulários só pode ser executada em debug.');
  }

  runApp(
    MaterialApp(
      title: 'Prévia dos formulários',
      theme: ThemeData(useMaterial3: true, brightness: Brightness.dark),
      initialRoute: '/register',
      routes: {
        '/register': (_) => const RegisterScreenWidget(),
        '/client': (_) => const ClientAppointmentWidget(),
      },
      debugShowCheckedModeBanner: false,
    ),
  );
}

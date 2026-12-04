import 'dart:math' as math;

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/flutter_flow/flutter_flow_util.dart';
import 'package:dyno_flow/pages/admin_dashboard.dart';
import 'package:dyno_flow/pages/client_appointment.dart';
import 'package:dyno_flow/pages/login_screen_model.dart';
import 'package:dyno_flow/pages/operator_home.dart';
import 'package:dyno_flow/pages/register_screen.dart';
import 'package:dyno_flow/theme/street_controls.dart';
import 'package:dyno_flow/theme/street_cover.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

class LoginScreenWidget extends StatefulWidget {
  const LoginScreenWidget({super.key});

  @override
  State<LoginScreenWidget> createState() => _LoginScreenWidgetState();
}

class _LoginScreenWidgetState extends State<LoginScreenWidget> {
  final _formKey = GlobalKey<FormState>();
  final _model = LoginScreenModel();

  bool _obscurePassword = true;
  bool _loading = false;

  @override
  void dispose() {
    _model.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_loading) return;
    if (!_formKey.currentState!.validate()) return;

    setState(() => _loading = true);

    try {
      final cred = await FirebaseAuth.instance.signInWithEmailAndPassword(
        email: _model.txtEmailController.text.trim(),
        password: _model.txtSenhaController.text,
      );

      final doc = await FirebaseFirestore.instance
          .collection('users')
          .doc(cred.user!.uid)
          .get();

      if (!mounted) return;

      if (!doc.exists) {
        await FirebaseAuth.instance.signOut();
        if (!mounted) return;

        showSnackbar(
          context,
          'Seu cadastro não foi encontrado. Fale com o administrador.',
        );
        return;
      }

      final data = doc.data()!;
      final status = (data['status'] ?? '').toString().toLowerCase();
      final role = (data['role'] ?? '').toString().toLowerCase();

      if (status != 'liberado') {
        await FirebaseAuth.instance.signOut();
        if (!mounted) return;

        showSnackbar(
          context,
          'Seu cadastro está aguardando liberação do administrador.',
        );
        return;
      }

      final Widget? destino = switch (role) {
        'admin' => const AdminDashboardWidget(),
        'operador' || 'operator' => const OperatorHomeWidget(),
        'cliente' || 'client' => const ClientAppointmentWidget(),
        _ => null,
      };

      if (destino == null) {
        await FirebaseAuth.instance.signOut();
        if (!mounted) return;

        showSnackbar(
          context,
          'Perfil não reconhecido. Fale com o administrador.',
        );
        return;
      }

      Navigator.pushReplacement<void, void>(
        context,
        MaterialPageRoute<void>(builder: (_) => destino),
      );
    } on FirebaseAuthException {
      if (!mounted) return;
      showSnackbar(context, 'E-mail ou senha incorretos.');
    } catch (_) {
      if (!mounted) return;
      showSnackbar(context, 'Não foi possível entrar. Tente novamente.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Theme(
      data: Street.formTheme(Theme.of(context)),
      child: Scaffold(
        backgroundColor: Street.asphalt,
        body: Stack(
          children: [
            const Positioned.fill(child: StreetCoverBackground()),
            SafeArea(
              child: Padding(
                padding: const EdgeInsets.only(top: 10),
                child: LayoutBuilder(
                  builder: (context, constraints) {
                    final isWide = constraints.maxWidth >= 900;
                    final wideHeight =
                        math.max(constraints.maxHeight - 80, 560.0);

                    return SingleChildScrollView(
                      padding: EdgeInsets.symmetric(
                        horizontal: isWide ? 48 : 20,
                        vertical: isWide ? 40 : 28,
                      ),
                      child: Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 1160),
                          child: isWide
                              ? SizedBox(
                                  height: wideHeight,
                                  child: Row(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Expanded(
                                        child: Align(
                                          alignment: Alignment.topLeft,
                                          child: _buildHero(compact: false),
                                        ),
                                      ),
                                      const SizedBox(width: 56),
                                      SizedBox(
                                        width: 430,
                                        child: _buildPanel(),
                                      ),
                                    ],
                                  ),
                                )
                              : Column(
                                  children: [
                                    _buildHero(compact: true),
                                    // Espaço para o carro aparecer atrás do
                                    // título.
                                    const SizedBox(height: 210),
                                    ConstrainedBox(
                                      constraints:
                                          const BoxConstraints(maxWidth: 480),
                                      child: _buildPanel(),
                                    ),
                                  ],
                                ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHero({required bool compact}) {
    final headline = compact ? 46.0 : 84.0;

    TextStyle display(double size, Color color, {double spacing = 0}) {
      return Street.title(size, color: color, spacing: spacing)
          .copyWith(height: 0.92);
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(width: 12, height: 12, color: Street.orange),
            const SizedBox(width: 10),
            Text('DYNO FLOW', style: display(22, Street.paper, spacing: 4)),
          ],
        ),
        SizedBox(height: compact ? 20 : 36),
        Text('TESTE. AJUSTE.', style: display(headline, Street.paper)),
        Text('ACELERA.', style: display(headline, Street.orange)),
        SizedBox(height: compact ? 14 : 18),
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 400),
          child: Text(
            'Agende o dinamômetro e acompanhe cada passada.',
            style: TextStyle(
              color: Street.paper.withValues(alpha: 0.75),
              fontSize: 16,
              height: 1.5,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildPanel() {
    return Container(
      decoration: BoxDecoration(
        color: Street.panel,
        border: Border.all(color: Street.line),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
            decoration: const BoxDecoration(
              border: Border(bottom: BorderSide(color: Street.line)),
            ),
            child: Text(
              'ACESSO',
              style: Street.title(
                15,
                color: Street.muted,
                spacing: 3,
                weight: FontWeight.w700,
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(28),
            child: Form(
              key: _formKey,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('ENTRAR', style: Street.title(44)),
                  const SizedBox(height: 8),
                  const Text(
                    'Use o e-mail e a senha do seu cadastro.',
                    style: TextStyle(color: Street.muted, fontSize: 14),
                  ),
                  const SizedBox(height: 26),
                  _fieldLabel('E-mail'),
                  TextFormField(
                    controller: _model.txtEmailController,
                    keyboardType: TextInputType.emailAddress,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.email],
                    style: const TextStyle(color: Street.paper, fontSize: 16),
                    validator: (value) {
                      if (value == null || value.trim().isEmpty) {
                        return 'Informe seu e-mail.';
                      }
                      if (!value.contains('@')) return 'E-mail inválido.';
                      return null;
                    },
                  ),
                  const SizedBox(height: 18),
                  _fieldLabel('Senha'),
                  TextFormField(
                    controller: _model.txtSenhaController,
                    obscureText: _obscurePassword,
                    textInputAction: TextInputAction.done,
                    autofillHints: const [AutofillHints.password],
                    onFieldSubmitted: (_) => _submit(),
                    style: const TextStyle(color: Street.paper, fontSize: 16),
                    decoration: InputDecoration(
                      suffixIcon: Padding(
                        padding: const EdgeInsets.all(6),
                        child: StreetButton(
                          label: _obscurePassword ? 'VER' : 'OCULTAR',
                          kind: StreetButtonKind.ghost,
                          height: 36,
                          fontSize: 14,
                          spacing: 1.5,
                          horizontalPadding: 10,
                          onPressed: () {
                            setState(
                              () => _obscurePassword = !_obscurePassword,
                            );
                          },
                        ),
                      ),
                    ),
                    validator: (value) {
                      if (value == null || value.isEmpty) {
                        return 'Informe sua senha.';
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 26),
                  StreetButton(
                    label: 'ENTRAR',
                    kind: StreetButtonKind.primary,
                    expand: true,
                    height: 54,
                    fontSize: 22,
                    spacing: 3,
                    loading: _loading,
                    onPressed: _submit,
                  ),
                  const SizedBox(height: 12),
                  StreetButton(
                    label: 'CRIAR CONTA',
                    expand: true,
                    onPressed: () {
                      Navigator.push<void>(
                        context,
                        MaterialPageRoute<void>(
                          builder: (_) => const RegisterScreenWidget(),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _fieldLabel(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Text(text.toUpperCase(), style: Street.label()),
    );
  }
}

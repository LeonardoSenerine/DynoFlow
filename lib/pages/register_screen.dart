import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/theme/street_controls.dart';
import 'package:dyno_flow/theme/street_cover.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

class RegisterScreenWidget extends StatefulWidget {
  const RegisterScreenWidget({super.key});

  @override
  State<RegisterScreenWidget> createState() => _RegisterScreenWidgetState();
}

class _RegisterScreenWidgetState extends State<RegisterScreenWidget> {
  final _formKey = GlobalKey<FormState>();
  final _nomeController = TextEditingController();
  final _emailController = TextEditingController();
  final _telefoneController = TextEditingController();
  final _placaController = TextEditingController();
  final _senhaController = TextEditingController();
  final _confirmaController = TextEditingController();

  bool _obscure = true;
  bool _loading = false;
  String _tipo = 'cliente';

  @override
  void dispose() {
    _nomeController.dispose();
    _emailController.dispose();
    _telefoneController.dispose();
    _placaController.dispose();
    _senhaController.dispose();
    _confirmaController.dispose();
    super.dispose();
  }

  void _msg(String texto) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(texto)));
  }

  String _normalizaPlaca(String texto) {
    return texto.toUpperCase().replaceAll(RegExp(r'[^A-Z0-9]'), '');
  }

  bool _placaValida(String texto) {
    // Aceita o modelo antigo (ABC1234) e o Mercosul (ABC1D23).
    return RegExp(r'^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$')
        .hasMatch(_normalizaPlaca(texto));
  }

  Future<void> _submit() async {
    if (_loading) return;
    if (!_formKey.currentState!.validate()) return;

    setState(() => _loading = true);

    try {
      final cred = await FirebaseAuth.instance.createUserWithEmailAndPassword(
        email: _emailController.text.trim(),
        password: _senhaController.text,
      );
      final uid = cred.user!.uid;

      final dados = <String, dynamic>{
        'uid': uid,
        'email': _emailController.text.trim(),
        'display_name': _nomeController.text.trim(),
        'phone_number': _telefoneController.text.trim(),
        'role': _tipo,
        'status': 'pendente',
        'created_time': FieldValue.serverTimestamp(),
      };

      if (_tipo == 'cliente') {
        dados['vehicle_plate'] = _normalizaPlaca(_placaController.text);
      }

      try {
        await FirebaseFirestore.instance
            .collection('users')
            .doc(uid)
            .set(dados);
      } catch (_) {
        // Remove a conta recém-criada se não conseguir gravar a ficha.
        await cred.user!.delete();
        rethrow;
      }

      await FirebaseAuth.instance.signOut();

      if (!mounted) return;
      _msg('Cadastro enviado! Aguarde a liberação do administrador.');
      Navigator.pop(context);
    } on FirebaseAuthException catch (error) {
      if (!mounted) return;

      if (error.code == 'email-already-in-use') {
        _msg('Este e-mail já está cadastrado.');
      } else if (error.code == 'weak-password') {
        _msg('Senha fraca. Use pelo menos 6 caracteres.');
      } else if (error.code == 'invalid-email') {
        _msg('E-mail inválido.');
      } else {
        _msg('Não foi possível cadastrar. Tente novamente.');
      }
    } catch (_) {
      if (!mounted) return;
      _msg('Não foi possível concluir o cadastro. Tente novamente.');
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
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final isWide = constraints.maxWidth >= 900;

                  return SingleChildScrollView(
                    padding: EdgeInsets.symmetric(
                      horizontal: isWide ? 48 : 20,
                      vertical: isWide ? 36 : 24,
                    ),
                    child: Center(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 1160),
                        child: isWide
                            ? Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Expanded(child: _buildHero(compact: false)),
                                  const SizedBox(width: 56),
                                  SizedBox(
                                    width: 470,
                                    child: _buildPanel(),
                                  ),
                                ],
                              )
                            : Column(
                                children: [
                                  _buildHero(compact: true),
                                  // Espaço para o carro aparecer atrás do título.
                                  const SizedBox(height: 200),
                                  ConstrainedBox(
                                    constraints:
                                        const BoxConstraints(maxWidth: 520),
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
          ],
        ),
      ),
    );
  }

  Widget _buildHero({required bool compact}) {
    final headline = compact ? 46.0 : 84.0;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        StreetButton(
          label: 'VOLTAR',
          icon: Icons.arrow_back_rounded,
          height: 44,
          spacing: 2,
          horizontalPadding: 16,
          onPressed: () => Navigator.maybePop(context),
        ),
        SizedBox(height: compact ? 22 : 36),
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(width: 12, height: 12, color: Street.orange),
            const SizedBox(width: 10),
            Text('DYNO FLOW', style: Street.title(22, spacing: 4)),
          ],
        ),
        SizedBox(height: compact ? 20 : 36),
        Align(
          alignment: Alignment.centerLeft,
          child: Text(
            'ENTRE PARA',
            style: Street.title(headline).copyWith(height: 0.92),
          ),
        ),
        Align(
          alignment: Alignment.centerLeft,
          child: Text(
            'O GRID.',
            style: Street.title(headline, color: Street.orange)
                .copyWith(height: 0.92),
          ),
        ),
        SizedBox(height: compact ? 14 : 18),
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 400),
          child: Text(
            'Crie seu perfil para acompanhar agendamentos e serviços.',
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
              'CADASTRO',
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
                  Text('CRIAR CONTA', style: Street.title(44)),
                  const SizedBox(height: 8),
                  const Text(
                    'Preencha seus dados para solicitar acesso.',
                    style: TextStyle(color: Street.muted, fontSize: 14),
                  ),
                  const SizedBox(height: 18),
                  _buildNotice(),
                  const SizedBox(height: 24),
                  _fieldLabel('Tipo de cadastro'),
                  Row(
                    children: [
                      Expanded(
                        child: StreetButton(
                          label: 'CLIENTE',
                          kind: StreetButtonKind.tab,
                          selected: _tipo == 'cliente',
                          expand: true,
                          spacing: 2,
                          horizontalPadding: 8,
                          onPressed: () => setState(() => _tipo = 'cliente'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: StreetButton(
                          label: 'FUNCIONÁRIO',
                          kind: StreetButtonKind.tab,
                          selected: _tipo == 'operador',
                          expand: true,
                          spacing: 2,
                          horizontalPadding: 8,
                          onPressed: () => setState(() => _tipo = 'operador'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  _fieldLabel('Nome completo'),
                  TextFormField(
                    controller: _nomeController,
                    textCapitalization: TextCapitalization.words,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.name],
                    style: const TextStyle(color: Street.paper, fontSize: 16),
                    validator: (value) =>
                        value == null || value.trim().length < 3
                            ? 'Informe seu nome.'
                            : null,
                  ),
                  const SizedBox(height: 18),
                  _fieldLabel('E-mail'),
                  TextFormField(
                    controller: _emailController,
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
                  _fieldLabel('Telefone com DDD'),
                  TextFormField(
                    controller: _telefoneController,
                    keyboardType: TextInputType.phone,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.telephoneNumber],
                    style: const TextStyle(color: Street.paper, fontSize: 16),
                    validator: (value) {
                      final digits =
                          (value ?? '').replaceAll(RegExp(r'[^0-9]'), '');
                      return digits.length < 10
                          ? 'Informe o telefone com DDD.'
                          : null;
                    },
                  ),
                  if (_tipo == 'cliente') ...[
                    const SizedBox(height: 18),
                    _fieldLabel('Placa do carro'),
                    TextFormField(
                      controller: _placaController,
                      textCapitalization: TextCapitalization.characters,
                      textInputAction: TextInputAction.next,
                      style: Street.title(24, spacing: 2),
                      decoration: const InputDecoration(hintText: 'ABC1D23'),
                      validator: (value) => _placaValida(value ?? '')
                          ? null
                          : 'Informe uma placa válida.',
                    ),
                  ],
                  const SizedBox(height: 18),
                  _fieldLabel('Senha'),
                  TextFormField(
                    controller: _senhaController,
                    obscureText: _obscure,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.newPassword],
                    style: const TextStyle(color: Street.paper, fontSize: 16),
                    decoration: InputDecoration(
                      suffixIcon: Padding(
                        padding: const EdgeInsets.all(6),
                        child: StreetButton(
                          label: _obscure ? 'VER' : 'OCULTAR',
                          kind: StreetButtonKind.ghost,
                          height: 36,
                          fontSize: 14,
                          spacing: 1.5,
                          horizontalPadding: 10,
                          onPressed: () => setState(() => _obscure = !_obscure),
                        ),
                      ),
                    ),
                    validator: (value) => value == null || value.length < 6
                        ? 'A senha precisa ter pelo menos 6 caracteres.'
                        : null,
                  ),
                  const SizedBox(height: 18),
                  _fieldLabel('Confirmar senha'),
                  TextFormField(
                    controller: _confirmaController,
                    obscureText: _obscure,
                    textInputAction: TextInputAction.done,
                    onFieldSubmitted: (_) => _submit(),
                    style: const TextStyle(color: Street.paper, fontSize: 16),
                    validator: (value) => value != _senhaController.text
                        ? 'As senhas não são iguais.'
                        : null,
                  ),
                  const SizedBox(height: 26),
                  StreetButton(
                    label: 'ENVIAR CADASTRO',
                    kind: StreetButtonKind.primary,
                    expand: true,
                    height: 54,
                    fontSize: 22,
                    spacing: 3,
                    loading: _loading,
                    onPressed: _submit,
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildNotice() {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: const BoxDecoration(
        color: Street.raised,
        border: Border(
          left: BorderSide(color: Street.orange, width: 4),
          top: BorderSide(color: Street.line),
          right: BorderSide(color: Street.line),
          bottom: BorderSide(color: Street.line),
        ),
      ),
      child: const Text(
        'Seu cadastro será analisado pelo administrador antes de ser liberado.',
        style: TextStyle(color: Street.muted, fontSize: 13, height: 1.4),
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

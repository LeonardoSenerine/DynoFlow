import 'package:flutter/material.dart';

class LoginScreenModel {
  // Controles para os campos de texto que a sua tela de login precisa
  final txtEmailController = TextEditingController();
  final txtSenhaController = TextEditingController();

  void dispose() {
    txtEmailController.dispose();
    txtSenhaController.dispose();
  }
}

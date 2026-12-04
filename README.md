# dyno_flow

A new Flutter project.

## Prévia isolada do histórico

Na raiz do projeto, abra a prévia no Chrome:

```powershell
flutter run -d chrome -t lib/dyno_history_preview.dart
```

Escolha **Histórico com registros** ou **Estado vazio**. O botão **Voltar**
retorna à seleção da prévia. Essa entrada usa somente dados fictícios e não
inicializa nem chama Firebase.

## Teste local do salvamento de orçamento

O modo de emuladores é opt-in e só funciona em builds de debug. A configuração
normal do app continua usando as opções Firebase padrão.

1. Deixe o Firestore Emulator rodando na porta `8080`. Em outro terminal,
   inicie somente o Auth Emulator, sem reiniciar o Firestore:

   ```powershell
   firebase emulators:start --only auth --project demo-dyno-flow-wolwik
   ```

2. Na raiz do projeto, crie a conta local e a ordem de teste:

   ```powershell
   npm.cmd run seed:emulator-ui-test
   ```

   O comando mostra o e-mail e a senha do operador de teste. Os dados são
   gravados apenas nos emuladores.

3. Abra o app no Chrome com a conexão local habilitada:

   ```powershell
   flutter run -d chrome --dart-define=USE_FIREBASE_EMULATORS=true
   ```

   Para Android Emulator, use `flutter run` com o mesmo `--dart-define`; o app
   conecta ao host `10.0.2.2`. Não use esse define em builds publicados.

4. Entre com as credenciais exibidas pelo comando de preparo. Abra a ordem
   `ui-budget-test`, informe mão de obra e/ou uma peça e toque em **Salvar
   orçamento**. A mensagem de sucesso confirma a gravação no Firestore
   Emulator.

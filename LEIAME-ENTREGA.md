# Dyno Flow — nota de entrega

App Flutter (web, Android e Windows) com Firebase (Auth + Firestore).
Projeto Firebase: `motorart-26fa4` (hospedagem em `build/web`).

## O que mudou nesta entrega

Todo o visual foi refeito ("street": preto asfalto, laranja, fonte condensada).
A lógica de login, cadastro, agendamento, aprovação, orçamento e dinamômetro
**não foi alterada**; só a aparência.

- Tema, botões e fundo compartilhados: `lib/theme/`
  - `street_theme.dart` (cores, textos, painel, etiqueta, tema de formulário)
  - `street_controls.dart` (botão único com hover, clique e foco)
  - `street_cover.dart` (foto de capa do login e do cadastro)
- Fonte Barlow Condensed e foto de capa: `assets/fonts/` e `assets/imagens/`
- Telas: login, cadastro, painel admin, orçamentos, cadastros pendentes,
  home do operador, detalhe da ordem, agendamento do cliente, teste de
  dinamômetro e histórico.

## Como rodar

Precisa do Flutter instalado (versão estável) e, no Windows, do
**Modo de Desenvolvedor** ligado (Configurações > Para desenvolvedores).

```powershell
flutter pub get
flutter run -d chrome
```

Para ver todas as telas com dados fictícios, **sem tocar no Firebase real**:

```powershell
flutter run -d chrome -t lib/gallery_preview.dart
```

Endereços: `#/login`, `#/register`, `#/client`, `#/operator`, `#/detail`,
`#/admin`, `#/pending`, `#/budgets`, `#/history`, `#/dyno`.

## Como publicar o site

```powershell
flutter build web
firebase deploy --only hosting
```

As regras do banco publicam à parte: `firebase deploy --only firestore:rules`.

## Pendências importantes (ler antes de publicar)

1. **Regras do Firestore (`firestore.rules`)**: não há permissão de `create`
   nem de `read` em `ordens_de_servico`, mas o cliente cria uma ordem ali
   (agendamento) e o operador lê a lista. Pode quebrar em produção se as
   regras publicadas forem iguais às do arquivo. **Conferir.**
2. **Painel do admin mostra dados de exemplo** escritos no código
   (faturamento, clientes, fluxo de caixa). Não vêm do banco.
3. **Nada foi testado contra o Firebase real** (login, cadastro, aprovar,
   salvar orçamento, agendar). As telas foram vistas só com dados fictícios.
4. O seletor de data aparece em inglês (o app não tem tradução para pt-BR).
5. Testes automáticos das regras: `npm install` e `npm run test:rules`
   (precisa de Java 21 ou mais novo para o emulador do Firestore).

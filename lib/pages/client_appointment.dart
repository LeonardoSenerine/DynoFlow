import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dyno_flow/flutter_flow/flutter_flow_util.dart';
import 'package:dyno_flow/theme/street_controls.dart';
import 'package:dyno_flow/theme/street_theme.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

class ClientAppointmentWidget extends StatefulWidget {
  const ClientAppointmentWidget({super.key});

  static const routeName = 'ClientAppointment';
  static const routePath = '/clientAppointment';

  @override
  State<ClientAppointmentWidget> createState() =>
      _ClientAppointmentWidgetState();
}

class _ClientAppointmentWidgetState extends State<ClientAppointmentWidget> {
  final _formKey = GlobalKey<FormState>();
  final _clientNameController = TextEditingController();
  final _carModelController = TextEditingController();
  final _plateController = TextEditingController();
  final _fuelController = TextEditingController();
  final _setupController = TextEditingController();

  bool _isSaving = false;
  DateTime _selectedDate = DateTime.now();
  TimeOfDay _selectedTime = const TimeOfDay(hour: 14, minute: 30);

  @override
  void dispose() {
    _clientNameController.dispose();
    _carModelController.dispose();
    _plateController.dispose();
    _fuelController.dispose();
    _setupController.dispose();
    super.dispose();
  }

  Future<void> _selectDate() async {
    final selected = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );
    if (selected != null && mounted) {
      setState(() => _selectedDate = selected);
    }
  }

  Future<void> _selectTime() async {
    final selected = await showTimePicker(
      context: context,
      initialTime: _selectedTime,
      // Horário no formato 24 h, como é usado no Brasil.
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(alwaysUse24HourFormat: true),
        child: child!,
      ),
    );
    if (selected != null && mounted) {
      setState(() => _selectedTime = selected);
    }
  }

  Future<void> _confirmAppointment() async {
    if (_formKey.currentState?.validate() != true) return;
    if (_isSaving) return;

    final currentUser = FirebaseAuth.instance.currentUser;
    if (currentUser == null) {
      showSnackbar(context, 'Você precisa estar logado para agendar.');
      return;
    }

    final scheduledDateTime = DateTime(
      _selectedDate.year,
      _selectedDate.month,
      _selectedDate.day,
      _selectedTime.hour,
      _selectedTime.minute,
    );

    setState(() => _isSaving = true);

    try {
      await FirebaseFirestore.instance.collection('ordens_de_servico').add({
        'uid': currentUser.uid,
        'nomeCliente': _clientNameController.text.trim(),
        'modeloCarro': _carModelController.text.trim(),
        'placa': _plateController.text.trim().toUpperCase(),
        'servicoExecutar': _setupController.text.trim(),
        'tipoCombustivel': _fuelController.text.trim(),
        'valorPecas': 0,
        'valorMaoDeObra': 0,
        'status': 'pendente',
        'dataAgendamento': Timestamp.fromDate(scheduledDateTime),
        'criadoEm': FieldValue.serverTimestamp(),
      });

      if (!mounted) return;
      showSnackbar(context, 'Agendamento enviado para aprovação.');
      Navigator.pop(context);
    } on FirebaseException catch (error) {
      if (!mounted) return;
      showSnackbar(
        context,
        'Não foi possível salvar o agendamento: ${error.message ?? error.code}',
      );
    } finally {
      if (mounted) setState(() => _isSaving = false);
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
            SafeArea(
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final compact = constraints.maxWidth < 700;
                  final padding = compact ? 18.0 : 40.0;

                  return Column(
                    children: [
                      Expanded(
                        child: SingleChildScrollView(
                          padding:
                              EdgeInsets.fromLTRB(padding, 32, padding, 24),
                          child: Center(
                            child: ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 760),
                              child: SizedBox(
                                width: double.infinity,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    _buildHeader(compact),
                                    const SizedBox(height: 28),
                                    _buildForm(),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                      _buildConfirmBar(padding),
                    ],
                  );
                },
              ),
            ),
          ],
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
        Text('NOVO AGENDAMENTO', style: Street.title(compact ? 42 : 64)),
        const SizedBox(height: 10),
        const Text(
          'Agende a sua puxada no dinamômetro',
          style: TextStyle(color: Street.muted, fontSize: 14),
        ),
      ],
    );
  }

  Widget _buildForm() {
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          StreetPanel(
            title: 'Dados do carro',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _AppointmentTextField(
                  controller: _clientNameController,
                  label: 'Nome do Cliente',
                  hint: 'Informe o nome completo',
                ),
                const SizedBox(height: 20),
                _AppointmentTextField(
                  controller: _carModelController,
                  label: 'Modelo do Carro',
                  hint: 'Ex: BMW 320',
                ),
                const SizedBox(height: 20),
                _AppointmentTextField(
                  controller: _plateController,
                  label: 'Placa',
                  hint: 'Ex: ABC1D23',
                  plate: true,
                ),
                const SizedBox(height: 20),
                _AppointmentTextField(
                  controller: _fuelController,
                  label: 'Tipo de Combustível',
                  hint: 'Ex: Etanol, Gasolina Podium, Metanol',
                ),
                const SizedBox(height: 20),
                _AppointmentTextField(
                  controller: _setupController,
                  label: 'Modificações do Carro',
                  hint: 'Ex: Stage 2, Intake, Downpipe, Turbo',
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          StreetPanel(
            title: 'Data e horário',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                LayoutBuilder(
                  builder: (context, constraints) {
                    final compact = constraints.maxWidth < 380;
                    final dateCard = _ScheduleCard(
                      label: 'Data',
                      value: DateFormat('dd/MM/yyyy').format(_selectedDate),
                      icon: Icons.calendar_today_rounded,
                      onTap: _selectDate,
                    );
                    final timeCard = _ScheduleCard(
                      label: 'Hora',
                      value: '${_selectedTime.hour.toString().padLeft(2, '0')}:'
                          '${_selectedTime.minute.toString().padLeft(2, '0')}',
                      icon: Icons.schedule_rounded,
                      onTap: _selectTime,
                    );

                    if (compact) {
                      return Column(
                        children: [
                          dateCard,
                          const SizedBox(height: 12),
                          timeCard,
                        ],
                      );
                    }
                    return Row(
                      children: [
                        Expanded(child: dateCard),
                        const SizedBox(width: 14),
                        Expanded(child: timeCard),
                      ],
                    );
                  },
                ),
                const SizedBox(height: 20),
                _buildNotice(),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildNotice() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: const BoxDecoration(
        color: Street.raised,
        border: Border(
          left: BorderSide(color: Street.orange, width: 4),
          top: BorderSide(color: Street.line),
          right: BorderSide(color: Street.line),
          bottom: BorderSide(color: Street.line),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('AGUARDANDO APROVAÇÃO', style: Street.title(20, spacing: 1.5)),
          const SizedBox(height: 6),
          const Text(
            'Seu pedido será enviado para a nossa equipe para análise.',
            style: TextStyle(color: Street.muted, fontSize: 13),
          ),
        ],
      ),
    );
  }

  Widget _buildConfirmBar(double padding) {
    return Container(
      decoration: const BoxDecoration(
        color: Street.asphalt,
        border: Border(top: BorderSide(color: Street.line)),
      ),
      padding: EdgeInsets.fromLTRB(padding, 14, padding, 16),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 760),
          child: StreetButton(
            label: 'CONFIRMAR AGENDAMENTO',
            kind: StreetButtonKind.primary,
            expand: true,
            height: 58,
            fontSize: 24,
            spacing: 3,
            loading: _isSaving,
            onPressed: _confirmAppointment,
          ),
        ),
      ),
    );
  }
}

class _AppointmentTextField extends StatelessWidget {
  const _AppointmentTextField({
    required this.controller,
    required this.label,
    required this.hint,
    this.plate = false,
  });

  final TextEditingController controller;
  final String label;
  final String hint;
  final bool plate;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Text(label.toUpperCase(), style: Street.label()),
        ),
        TextFormField(
          controller: controller,
          textCapitalization: plate
              ? TextCapitalization.characters
              : TextCapitalization.sentences,
          style: plate
              ? Street.title(24, spacing: 2)
              : const TextStyle(color: Street.paper, fontSize: 16),
          decoration: InputDecoration(hintText: hint),
          validator: (value) => value == null || value.trim().isEmpty
              ? 'Informe ${label.toLowerCase()}.'
              : null,
        ),
      ],
    );
  }
}

class _ScheduleCard extends StatelessWidget {
  const _ScheduleCard({
    required this.label,
    required this.value,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final String value;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return StreetInteractive(
      onTap: onTap,
      builder: (context, hovered, pressed, focused) {
        return AnimatedContainer(
          duration: const Duration(milliseconds: 110),
          padding: const EdgeInsets.all(16),
          transform:
              pressed ? Matrix4.translationValues(0, 1, 0) : Matrix4.identity(),
          decoration: BoxDecoration(
            color: pressed
                ? Street.orange.withValues(alpha: 0.12)
                : hovered
                    ? Street.raised
                    : Street.asphalt,
            border: Border.all(
              color:
                  hovered || pressed || focused ? Street.orange : Street.line,
              width: 1.5,
            ),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(label.toUpperCase(), style: Street.label()),
                    const SizedBox(height: 8),
                    Text(value, style: Street.title(32, spacing: 1)),
                  ],
                ),
              ),
              Icon(icon, color: Street.orange, size: 24),
            ],
          ),
        );
      },
    );
  }
}

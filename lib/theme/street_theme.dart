import 'package:flutter/material.dart';

/// Paleta e estilos do visual "street" usado em todo o app.
class Street {
  const Street._();

  static const Color asphalt = Color(0xFF0E0E0E);
  static const Color panel = Color(0xFF161616);
  static const Color raised = Color(0xFF1D1D1D);
  static const Color line = Color(0xFF2E2E2E);
  static const Color orange = Color(0xFFFF5A1F);
  static const Color orangeDeep = Color(0xFF7A2E10);
  static const Color paper = Color(0xFFF2EFE8);
  static const Color muted = Color(0xFF8C8C86);
  static const Color green = Color(0xFF3DDC97);
  static const Color error = Color(0xFFFF6B6B);

  /// Fonte condensada empacotada em assets/fonts.
  static const String display = 'BarlowCondensed';

  static TextStyle title(
    double size, {
    Color color = paper,
    double spacing = 0,
    FontWeight weight = FontWeight.w800,
  }) {
    return TextStyle(
      fontFamily: display,
      fontWeight: weight,
      fontSize: size,
      height: 1,
      letterSpacing: spacing,
      color: color,
    );
  }

  static TextStyle label({Color color = muted, double size = 11}) {
    return TextStyle(
      color: color,
      fontSize: size,
      fontWeight: FontWeight.w700,
      letterSpacing: 1.6,
    );
  }

  /// Tema para telas com formulário: campos retos, foco laranja, erro
  /// vermelho. Rótulos flutuantes (labelText) ou texto acima do campo.
  static ThemeData formTheme(ThemeData base) {
    const radius = BorderRadius.zero;

    return base.copyWith(
      brightness: Brightness.dark,
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: orange,
        selectionColor: orange.withValues(alpha: 0.35),
        selectionHandleColor: orange,
      ),
      colorScheme: base.colorScheme.copyWith(
        brightness: Brightness.dark,
        primary: orange,
        secondary: orange,
        surface: panel,
        onSurface: paper,
      ),
      scaffoldBackgroundColor: asphalt,
      dialogTheme: DialogThemeData(
        backgroundColor: panel,
        shape: const RoundedRectangleBorder(
          side: BorderSide(color: line),
        ),
        titleTextStyle: title(28, spacing: 0.5),
        contentTextStyle: const TextStyle(
          color: muted,
          fontSize: 14,
          height: 1.5,
        ),
      ),
      snackBarTheme: const SnackBarThemeData(
        backgroundColor: raised,
        behavior: SnackBarBehavior.floating,
        contentTextStyle: TextStyle(color: paper, fontSize: 14),
        shape: RoundedRectangleBorder(side: BorderSide(color: line)),
      ),
      datePickerTheme: const DatePickerThemeData(
        backgroundColor: panel,
        shape: RoundedRectangleBorder(side: BorderSide(color: line)),
      ),
      timePickerTheme: const TimePickerThemeData(
        backgroundColor: panel,
        shape: RoundedRectangleBorder(side: BorderSide(color: line)),
      ),
      inputDecorationTheme: const InputDecorationTheme(
        filled: true,
        fillColor: asphalt,
        labelStyle: TextStyle(color: muted),
        floatingLabelStyle: TextStyle(
          color: orange,
          fontWeight: FontWeight.w700,
        ),
        hintStyle: TextStyle(color: Color(0xFF5A5A55)),
        suffixStyle: TextStyle(color: muted),
        errorStyle: TextStyle(color: error, fontSize: 12),
        contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        border: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: line, width: 1.5),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: line, width: 1.5),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: orange, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: error, width: 1.5),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: radius,
          borderSide: BorderSide(color: error, width: 2),
        ),
      ),
    );
  }
}

/// Painel de cantos retos com cabeçalho opcional.
class StreetPanel extends StatelessWidget {
  const StreetPanel({
    super.key,
    required this.child,
    this.title,
    this.subtitle,
    this.trailing,
    this.padding = const EdgeInsets.all(22),
  });

  final Widget child;
  final String? title;
  final String? subtitle;
  final Widget? trailing;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: Street.panel,
        border: Border.all(color: Street.line),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (title != null)
            Container(
              padding: const EdgeInsets.fromLTRB(22, 16, 22, 14),
              decoration: const BoxDecoration(
                border: Border(bottom: BorderSide(color: Street.line)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title!.toUpperCase(),
                          style: Street.title(24, spacing: 1),
                        ),
                        if (subtitle != null) ...[
                          const SizedBox(height: 6),
                          Text(
                            subtitle!,
                            style: const TextStyle(
                              color: Street.muted,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  if (trailing != null) trailing!,
                ],
              ),
            ),
          Padding(padding: padding, child: child),
        ],
      ),
    );
  }
}

/// Etiqueta retangular de status (ex.: PAGO, PENDENTE).
class StatusTag extends StatelessWidget {
  const StatusTag({super.key, required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        border: Border.all(color: color, width: 1.2),
      ),
      child: Text(
        label.toUpperCase(),
        style: Street.title(15,
            color: color, spacing: 1.6, weight: FontWeight.w700),
      ),
    );
  }
}

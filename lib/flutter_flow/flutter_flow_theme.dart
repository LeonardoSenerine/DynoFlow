import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class FlutterFlowTheme {
  FlutterFlowTheme._(this.isDarkMode);

  factory FlutterFlowTheme.of(BuildContext context) {
    return FlutterFlowTheme._(
      Theme.of(context).brightness == Brightness.dark,
    );
  }

  final bool isDarkMode;

  static ThemeData get themeData => ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF1565C0)),
        useMaterial3: true,
      );

  TextStyle get bodyMedium => GoogleFonts.roboto(
        fontSize: 14,
        color: primaryText,
      );
  TextStyle get bodyLarge => GoogleFonts.roboto(
        fontSize: 16,
        color: primaryText,
      );
  TextStyle get bodySmall => GoogleFonts.roboto(
        fontSize: 12,
        color: secondaryText,
      );
  TextStyle get titleLarge => GoogleFonts.roboto(
        fontSize: 22,
        fontWeight: FontWeight.bold,
        color: primaryText,
      );

  Color get primary =>
      isDarkMode ? const Color(0xFF90CAF9) : const Color(0xFF1565C0);
  Color get primaryColor => primary;
  Color get secondary =>
      isDarkMode ? const Color(0xFF80CBC4) : const Color(0xFF00897B);
  Color get secondaryColor => secondary;
  Color get tertiary =>
      isDarkMode ? const Color(0xFFFFCC80) : const Color(0xFFEF6C00);
  Color get tertiaryColor => tertiary;
  Color get alternate =>
      isDarkMode ? const Color(0xFF424242) : const Color(0xFFE0E0E0);
  Color get primaryBackground =>
      isDarkMode ? const Color(0xFF121212) : Colors.white;
  Color get secondaryBackground =>
      isDarkMode ? const Color(0xFF1E1E1E) : const Color(0xFFF1F4F8);
  Color get primaryText => isDarkMode ? Colors.white : const Color(0xFF1A1A1A);
  Color get secondaryText =>
      isDarkMode ? const Color(0xFFBDBDBD) : const Color(0xFF616161);
  Color get error =>
      isDarkMode ? const Color(0xFFEF9A9A) : const Color(0xFFC62828);
  Color get info =>
      isDarkMode ? const Color(0xFF90CAF9) : const Color(0xFF0277BD);
  Color get success =>
      isDarkMode ? const Color(0xFFA5D6A7) : const Color(0xFF2E7D32);
  Color get warning =>
      isDarkMode ? const Color(0xFFFFE082) : const Color(0xFFED6C02);
}

extension TextStyleHelper on TextStyle {
  TextStyle override({
    String? fontFamily,
    Color? color,
    double? fontSize,
    FontWeight? fontWeight,
    FontStyle? fontStyle,
    double? lineHeight,
    double? letterSpacing,
  }) =>
      GoogleFonts.getFont(
        fontFamily ?? 'Roboto',
        color: color ?? this.color,
        fontSize: fontSize ?? this.fontSize,
        fontWeight: fontWeight ?? this.fontWeight,
        fontStyle: fontStyle ?? this.fontStyle,
        height: lineHeight ?? height,
        letterSpacing: letterSpacing ?? this.letterSpacing,
      );
}

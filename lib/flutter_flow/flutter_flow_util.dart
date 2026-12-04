import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

void showSnackbar(BuildContext context, String message) {
  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
}

String formatNumber(num value, {String? format}) {
  if (format == null || format.isEmpty) {
    return NumberFormat.decimalPattern().format(value);
  }
  return NumberFormat(format).format(value);
}

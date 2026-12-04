import 'package:flutter/material.dart';

class FFButtonWidget extends StatelessWidget {
  final String text;
  final VoidCallback onPressed;
  final double? width;
  final double? height;
  final Color? color;
  final TextStyle? textStyle;

  const FFButtonWidget({
    super.key,
    required this.text,
    required this.onPressed,
    this.width,
    this.height,
    this.color,
    this.textStyle,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      height: height,
      child: ElevatedButton(
        style: ElevatedButton.styleFrom(backgroundColor: color ?? Colors.blue),
        onPressed: onPressed,
        child: Text(text,
            style: textStyle ?? const TextStyle(color: Colors.white)),
      ),
    );
  }
}

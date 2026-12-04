import 'package:dyno_flow/theme/street_theme.dart';
import 'package:flutter/material.dart';

/// Base para qualquer elemento clicável: entrega os estados de hover,
/// clique (pressionado) e foco de teclado ao [builder], mostra o cursor de
/// mãozinha e ativa com Enter/Espaço.
class StreetInteractive extends StatefulWidget {
  const StreetInteractive({
    super.key,
    required this.onTap,
    required this.builder,
    this.tooltip,
  });

  /// Nulo = desabilitado.
  final VoidCallback? onTap;
  final Widget Function(
    BuildContext context,
    bool hovered,
    bool pressed,
    bool focused,
  ) builder;
  final String? tooltip;

  @override
  State<StreetInteractive> createState() => _StreetInteractiveState();
}

class _StreetInteractiveState extends State<StreetInteractive> {
  bool _hovered = false;
  bool _pressed = false;
  bool _focused = false;

  @override
  Widget build(BuildContext context) {
    final enabled = widget.onTap != null;

    Widget child = FocusableActionDetector(
      enabled: enabled,
      mouseCursor:
          enabled ? SystemMouseCursors.click : SystemMouseCursors.basic,
      onShowHoverHighlight: (value) => setState(() => _hovered = value),
      onShowFocusHighlight: (value) => setState(() => _focused = value),
      actions: {
        ActivateIntent: CallbackAction<ActivateIntent>(
          onInvoke: (_) {
            widget.onTap?.call();
            return null;
          },
        ),
      },
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: enabled ? (_) => setState(() => _pressed = true) : null,
        onTapUp: enabled ? (_) => setState(() => _pressed = false) : null,
        onTapCancel: enabled ? () => setState(() => _pressed = false) : null,
        onTap: widget.onTap,
        child: widget.builder(
          context,
          enabled && _hovered,
          enabled && _pressed,
          enabled && _focused,
        ),
      ),
    );

    child = Semantics(button: true, enabled: enabled, child: child);
    if (widget.tooltip != null) {
      child = Tooltip(message: widget.tooltip, child: child);
    }
    return child;
  }
}

enum StreetButtonKind {
  /// Ação principal: laranja sólido.
  primary,

  /// Ação secundária: contorno cinza.
  outline,

  /// Ação secundária de destaque: contorno laranja.
  accent,

  /// Ação destrutiva/recusa: texto vermelho, sem contorno.
  danger,

  /// Ação discreta (ex.: "VER" na senha).
  ghost,

  /// Aba: laranja sólido quando [StreetButton.selected], senão contorno.
  tab,
}

/// Botão do app, com hover, clique e foco visíveis.
class StreetButton extends StatelessWidget {
  const StreetButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.kind = StreetButtonKind.outline,
    this.icon,
    this.trailingIcon,
    this.selected = false,
    this.expand = false,
    this.loading = false,
    this.height = 48,
    this.fontSize = 18,
    this.spacing = 1.8,
    this.horizontalPadding = 18,
    this.tooltip,
  });

  final String label;
  final VoidCallback? onPressed;
  final StreetButtonKind kind;
  final IconData? icon;
  final IconData? trailingIcon;
  final bool selected;

  /// Ocupa toda a largura disponível.
  final bool expand;

  /// Mostra um indicador de progresso e ignora cliques.
  final bool loading;
  final double height;
  final double fontSize;
  final double spacing;
  final double horizontalPadding;
  final String? tooltip;

  static const Color _orangeHover = Color(0xFFFF7B45);
  static const Color _orangePressed = Color(0xFFD9440F);

  @override
  Widget build(BuildContext context) {
    final enabled = onPressed != null && !loading;

    return StreetInteractive(
      onTap: enabled ? onPressed : null,
      tooltip: tooltip,
      builder: (context, hovered, pressed, focused) {
        final solid = kind == StreetButtonKind.primary ||
            (kind == StreetButtonKind.tab && selected);

        Color background = Colors.transparent;
        Color border = Colors.transparent;
        Color foreground = Street.paper;

        if (solid) {
          background = pressed
              ? _orangePressed
              : hovered
                  ? _orangeHover
                  : Street.orange;
          border = background;
          foreground = Street.asphalt;
        } else {
          switch (kind) {
            case StreetButtonKind.accent:
              foreground = Street.orange;
              border = Street.orange;
              background = pressed
                  ? Street.orange.withValues(alpha: 0.26)
                  : hovered
                      ? Street.orange.withValues(alpha: 0.12)
                      : Colors.transparent;
            case StreetButtonKind.danger:
              foreground = Street.error;
              background = pressed
                  ? Street.error.withValues(alpha: 0.24)
                  : hovered
                      ? Street.error.withValues(alpha: 0.12)
                      : Colors.transparent;
            case StreetButtonKind.ghost:
              foreground = hovered || pressed ? Street.paper : Street.muted;
              background = pressed
                  ? Street.paper.withValues(alpha: 0.12)
                  : hovered
                      ? Street.paper.withValues(alpha: 0.06)
                      : Colors.transparent;
            case StreetButtonKind.outline:
            case StreetButtonKind.tab:
            case StreetButtonKind.primary:
              foreground = Street.paper;
              border = hovered || pressed ? Street.paper : Street.line;
              background = pressed
                  ? Street.paper.withValues(alpha: 0.14)
                  : hovered
                      ? Street.paper.withValues(alpha: 0.07)
                      : Colors.transparent;
          }
        }

        final bold = solid ? FontWeight.w800 : FontWeight.w700;
        final textStyle = Street.title(
          fontSize,
          color: foreground,
          spacing: spacing,
          weight: bold,
        );

        final Widget content = loading
            ? SizedBox(
                width: 22,
                height: 22,
                child: CircularProgressIndicator(
                  strokeWidth: 2.5,
                  color: foreground,
                ),
              )
            : Row(
                mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  if (icon != null) ...[
                    Icon(icon, size: fontSize + 1, color: foreground),
                    const SizedBox(width: 9),
                  ],
                  // Encolhe o texto em vez de cortá-lo com "...".
                  Flexible(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(label, maxLines: 1, style: textStyle),
                    ),
                  ),
                  if (trailingIcon != null) ...[
                    const SizedBox(width: 9),
                    Icon(trailingIcon, size: fontSize + 1, color: foreground),
                  ],
                ],
              );

        final disabled = onPressed == null;

        return Opacity(
          opacity: disabled ? 0.45 : 1,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 110),
            curve: Curves.easeOut,
            height: height,
            width: expand ? double.infinity : null,
            padding: EdgeInsets.symmetric(horizontal: horizontalPadding),
            alignment: expand ? Alignment.center : null,
            transform: pressed
                ? Matrix4.translationValues(0, 1, 0)
                : Matrix4.identity(),
            decoration: BoxDecoration(
              color: background,
              border: Border.all(color: border, width: 1.5),
            ),
            foregroundDecoration: focused
                ? BoxDecoration(
                    border: Border.all(color: Street.paper, width: 2),
                  )
                : null,
            child: expand ? content : Center(widthFactor: 1, child: content),
          ),
        );
      },
    );
  }
}

/// Botão quadrado só com ícone (ex.: remover peça).
class StreetIconButton extends StatelessWidget {
  const StreetIconButton({
    super.key,
    required this.icon,
    required this.onPressed,
    this.color = Street.muted,
    this.tooltip,
    this.size = 40,
  });

  final IconData icon;
  final VoidCallback? onPressed;
  final Color color;
  final String? tooltip;
  final double size;

  @override
  Widget build(BuildContext context) {
    return StreetInteractive(
      onTap: onPressed,
      tooltip: tooltip,
      builder: (context, hovered, pressed, focused) {
        return Opacity(
          opacity: onPressed == null ? 0.45 : 1,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 110),
            width: size,
            height: size,
            transform: pressed
                ? Matrix4.translationValues(0, 1, 0)
                : Matrix4.identity(),
            decoration: BoxDecoration(
              color: pressed
                  ? color.withValues(alpha: 0.24)
                  : hovered
                      ? color.withValues(alpha: 0.12)
                      : Colors.transparent,
              border: Border.all(
                color: hovered || pressed ? color : Street.line,
                width: 1.5,
              ),
            ),
            foregroundDecoration: focused
                ? BoxDecoration(
                    border: Border.all(color: Street.paper, width: 2),
                  )
                : null,
            child: Icon(icon, size: size * 0.5, color: color),
          ),
        );
      },
    );
  }
}

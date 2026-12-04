import 'package:flutter/material.dart';

/// Fundo com a foto de capa usado no login e no cadastro.
///
/// Em telas largas a foto ocupa tudo (espelhada: carro à esquerda, área escura
/// à direita para o painel). Em telas estreitas vira um banner no topo que se
/// dissolve no preto. Deve ficar dentro de um `Stack`, em `Positioned.fill`.
class StreetCoverBackground extends StatelessWidget {
  const StreetCoverBackground({super.key});

  static const String asset = 'assets/imagens/capa-login.webp';
  static const double _bannerHeight = 480;
  static const double _wideBreakpoint = 900;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth >= _wideBreakpoint) return _wide();
        return _compact();
      },
    );
  }

  Widget _image() {
    return RepaintBoundary(
      child: Transform(
        alignment: Alignment.center,
        transform: Matrix4.diagonal3Values(-1, 1, 1),
        child: Image.asset(
          asset,
          fit: BoxFit.cover,
          alignment: Alignment.centerRight,
          filterQuality: FilterQuality.medium,
          errorBuilder: (_, __, ___) => const SizedBox.shrink(),
        ),
      ),
    );
  }

  Widget _wide() {
    return Stack(
      fit: StackFit.expand,
      children: [
        _image(),
        // Escurece topo (título), base e a região do painel.
        const DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                Color(0xE60E0E0E),
                Color(0x660E0E0E),
                Color(0x000E0E0E),
                Color(0xB30E0E0E),
              ],
              stops: [0.0, 0.32, 0.6, 1.0],
            ),
          ),
        ),
        const DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
              colors: [
                Color(0x000E0E0E),
                Color(0x000E0E0E),
                Color(0xCC0E0E0E),
              ],
              stops: [0.0, 0.5, 1.0],
            ),
          ),
        ),
      ],
    );
  }

  Widget _compact() {
    return Stack(
      children: [
        Positioned(
          top: 0,
          left: 0,
          right: 0,
          height: _bannerHeight,
          child: Stack(
            fit: StackFit.expand,
            children: [
              _image(),
              const DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Color(0xE60E0E0E),
                      Color(0x330E0E0E),
                      Color(0x000E0E0E),
                      Color(0xFF0E0E0E),
                    ],
                    stops: [0.0, 0.3, 0.6, 1.0],
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

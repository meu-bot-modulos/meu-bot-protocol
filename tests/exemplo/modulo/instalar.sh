#!/bin/bash
# Liga o exemplo: grava uma marca na pasta de estado do módulo. Rodar de novo dá no mesmo.
set -euo pipefail
: "${MODULO_DIR:?este script roda pelo meu-bot, que diz onde fica a pasta do módulo}"
mkdir -p "$MODULO_DIR"
date -u +%Y-%m-%dT%H:%M:%SZ > "$MODULO_DIR/instalado-em"
echo "exemplo instalado"

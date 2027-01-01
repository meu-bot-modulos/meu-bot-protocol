#!/bin/bash
# Desfaz só o que o instalar fez, e funciona mesmo se ele parou no meio.
set -uo pipefail
rm -f "${MODULO_DIR:?}/instalado-em"
echo "exemplo removido"

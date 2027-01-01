#!/bin/bash
# Uma linha por ferramenta e, no fim, teste=ok ou teste=erro <motivo>.
[ -f "${MODULO_DIR:?}/instalado-em" ] || { echo "teste=erro o módulo não foi instalado"; exit 0; }
printf 'ferramenta\tsaudar\tEscreve a saudação das opções\n'
echo "teste=ok"

# Mudanças

## MBP 1 (31 dez 2026)

- A primeira versão: o contrato que o meu-bot já lia ganha nome, especificação e validador.
- O validador pode ser chamado do CI de um módulo em uma linha (`.github/workflows/validar.yml@v1`).

## 1.1.0 (1 jan 2027), ainda MBP 1

- A especificação ganhou os níveis de obrigação (**tem de**, **deveria**, **pode**), quem é quem, a segurança, os dados e a lista "Pronto para publicar".
- `ciclo.mjs`: a prova de que o módulo instala, testa, desliga e liga de novo. O workflow chamável a roda com `ciclo: true`.
- `GUIA.md` (seu primeiro módulo) e `ERROS.md` (cada frase do validador, com a causa e o conserto).
- O exemplo saiu de `tests/exemplo` para `exemplo/`.
- Nenhum módulo válido deixou de valer.

## 1.2.0, ainda MBP 1

- Campo opcional `avisos`: o módulo com página pode avisar com ela fechada, respondendo `GET /__meu-bot/avisos`. Só avisa quem a pessoa deixou, na ficha.
- Nenhum módulo válido deixou de valer, e app que não conhece o campo o ignora.

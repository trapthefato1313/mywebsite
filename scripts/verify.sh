#!/usr/bin/env bash
# Gera SHA256SUMS para os ficheiros que sao servidos ao visitante.
# Corre localmente antes de cada commit; o ficheiro resultante e publicado
# para que qualquer pessoa possa confirmar a integridade do que recebeu.
set -euo pipefail

cd "$(dirname "$0")/.."

# As fotografias entram na lista: o rodapé diz que qualquer pessoa pode
# confirmar os ficheiros que recebeu, e uma foto trocada em silencio seria
# exactamente o que essa afirmação não permite.
TARGETS=(index.html 404.html robots.txt site.webmanifest assets/css/style.css assets/js/site.js assets/img/favicon.svg)
while IFS= read -r foto; do
  TARGETS+=("$foto")
done < <(find assets/img -maxdepth 1 -type f -name '*.jpg' | sort)

for alvo in "${TARGETS[@]}"; do
  [ -f "$alvo" ] || { echo "falta: $alvo" >&2; exit 1; }
done

{
  for alvo in "${TARGETS[@]}"; do
    sha256sum "$alvo"
  done
} > SHA256SUMS

echo "SHA256SUMS escrito com ${#TARGETS[@]} ficheiros."

# Verificacao local, para apanhar alteracoes esquecidas.
if command -v sha256sum >/dev/null 2>&1; then
  sha256sum -c SHA256SUMS >/dev/null && echo "coerente."
fi

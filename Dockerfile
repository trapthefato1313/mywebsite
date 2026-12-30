# Imagem mínima para a via "Factweb" (registo manual no FluxCloud).
# A via mais simples continua a ser o Orbit — este ficheiro existe para
# quem quer controlar a imagem e a porta.
#
# Para máxima previsibilidade, fixa a imagem por digest em vez de tag:
#   FROM node:22-alpine@sha256:<digest>
# Uma tag pode ser repontada para conteúdo diferente sem aviso.

FROM node:22-alpine

WORKDIR /app
COPY . .

ENV APP_PORT=8080
ENV NODE_ENV=production

# O servidor so le ficheiros: nao precisa de root.
USER node

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${APP_PORT}/" >/dev/null || exit 1

CMD ["node", "server.js"]

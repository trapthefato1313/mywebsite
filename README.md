# Gabriel Ukjent Oliveira Santos

A minha história, em linha do tempo.

Site estático em HTML, CSS e JavaScript puros. Sem dependências, sem
frameworks, sem build, sem analytics, sem cookies, sem webfonts, sem
pedidos a domínios de terceiros.

---

## Porquê assim

A escolha da stack é a escolha sobre confiança. Um site pessoal não precisa de
uma framework, mas uma framework precisa de atenção permanente: dependências
transitivas, atualizações automáticas, possíveis vulnerabilidades, um
`node_modules` com milhares de pacotes que ninguém no projecto leu.

Aqui não há nada disso. Concretamente:

| Promessa | Como é cumprida |
| --- | --- |
| Sem dependências | `package.json` tem `"dependencies": {}`. Não há `node_modules`. |
| Sem backdoor | Nenhum script de terceiros. O único JavaScript é `assets/js/site.js`, 360 linhas. |
| Sem rastreio | Sem analytics, sem cookies, sem beacons. `robots.txt` confirma. |
| Sem fontes externas | Tipografia de sistema. Zero requisições para fora do domínio. |
| Servidor auditável | `server.js` são 156 linhas de `node:http`, sem hiding nenhum. |
| Verificável | `SHA256SUMS` permite confirmar cada ficheiro servido. |
| Legível sem rede | Abre com `file://` se o computer não tiver internet. |

O único custo: escrever à mão o que um gerador fazia por ti. Em troca, o
ficheiro que chega ao browser é exactamente o ficheiro que está no Git.

## Correr localmente

Não precisas de instalar nada para ver o site. Qualquer servidor estático
serve:

```bash
bun run server.js      # http://localhost:8080
# ou
node server.js
# ou simplesmente abrir index.html no browser
```

Para DEVELOPER (com recarga e o health check que o Flux usa):

```bash
APP_PORT=8080 bun run server.js
```

Porta: o servidor lê `APP_PORT`, depois `PORT`, e cai em `8080`.

## Estrutura

```
index.html            a página inteira — a linha do tempo vive aqui
404.html              página de erro
server.js             servidor de estáticos, zero dependências
Dockerfile            para a via Factweb (registo manual no FluxCloud)
package.json          sem dependências; só o comando de arranque
site.webmanifest      instalação como app
robots.txt            permite tudo, não há nada a esconder
SHA256SUMS            hashes de tudo o que é servido
scripts/verify.sh     regenera o SHA256SUMS
assets/css/style.css  todo o visual
assets/js/site.js     revelação dos marcos ao scroll; o ano no rodapé
assets/img/favicon.svg
```

## Editar a linha do tempo

Abre `index.html` e procura `EDITAR A LINHA DO TEMPO`. Copia um bloco
`<li class="tl__item">` inteiro e muda o ano, o título e o texto. Não há
ficheiros de dados nem build: o que está no HTML é o site.

Depois de editar, regenera os hashes:

```bash
bash scripts/verify.sh
```

E faz commit, porque o deploy lê do Git.

---

# Deploy no Run on Flux

O alvo é o [Orbit](https://orbit.runonflux.com), o "Deploy with Git" do
FluxCloud: apontas o repositório, escolhes a porta, e a aplicação é publicada
em vários nós da rede. Push para o Git passa a ser deploy.

## Pré-requisitos

- O repositório no GitHub (já tens: `github.com/trapthefato1313/mywebsite`).
  Público, ou privado com um token do GitHub.
- Uma carteira Zelcore com FLUX, para pagar os recursos do nó.
- Uma máquina a correr um nó FluxOS, ou o [FluxOS Dashboard]
  (<https://dashboard.runonflux.com>) onde queres registar a app.

## Passo 1 — publicar o código

```bash
git add -A
git commit -m "Site pessoal: linha do tempo"
git push origin main
```

## Passo 2 — registar a app

Em <https://dashboard.runonflux.com> (ou no Orbit), cria uma app com estes
valores:

| Campo | Valor |
| --- | --- |
| App Name | `gabriel-oliveira` (tem de ser único na rede) |
| Docker Image | `runonflux/orbit:latest` |
| Git Repo | `https://github.com/trapthefato1313/mywebsite` |
| Branch | `main` |
| Port | `8080` |
| Repository Type | `auto` (detecta Node pelo `package.json`) |
| Build Command | deixar vazio — não há build |
| Run Command | `npm start` (automático) |
| Geolocation | global |

### Variáveis de ambiente (obrigatórias)

Sem estas, o deploy falha. Vê-las no separador de env vars da app:

| Variável | Valor | Porque |
| --- | --- | --- |
| `GIT_REPO_URL` | `https://github.com/trapthefato1313/mywebsite` | o repo de onde o Orbit clona |
| `APP_PORT` | `8080` | tem de bater certo com a Port acima |
| `GIT_TOKEN` | `ghp_…` | **só se o repo for privado** — sem isto o clone falha |
| `POLLING_INTERVAL` | `300` | faz o Orbit re-clonar de 5 em 5 minutos |

O `GIT_TOKEN` é um Personal Access Token do GitHub com scope `repo`
(*Settings → Developer settings → Personal access tokens*). Se o repo for
público, não é preciso.

Nota sobre repo privado: no Orbit alojado, repos privados contam como
*Enterprise* e correm apenas em nós ArcaneOS, com mais uma taxa mensal. Se
preferires evitar a taxa, tornar o repo público resolve o `GIT_TOKEN` — mas
isso expõe também `server.js`, o `Dockerfile` e a estrutura do servidor.

## Como actualizar depois de registado

**É só `git push`.** O Orbit subscreve o branch escolhido e cada push
dispara um build e um redesploy. Não há comando manual.

Se preferires não depender do webhook, o `POLLING_INTERVAL` já faz o mesmo
por polling. Para deploy instantâneo com webhook, é preciso expor a porta
`9001` e apontar um webhook do GitHub para
`https://<app>-9001.app.runonflux.io/webhook` com o mesmo `WEBHOOK_SECRET`.

Para ver o que se passa (se tiveres SSH ao nó):

```bash
docker logs gabriel-oliveira          # log do build/deploy
docker exec gabriel-oliveira tail -f /app/logs/update.log
docker restart gabriel-oliveira       # reinicia o contentor
```

### Se o URL devolver 503

Um 503 do `FDM` (a página `Error 503 FDM-…`) **não** é o teu código a
errar: o domínio está registado e a resolver, mas o FDM não encontra
nenhuma app saudável por trás. Ou seja, a app não está a correr. Causas
comuns, por ordem:

1. O `GIT_TOKEN` falta e o repo é privado — o clone falhou no arranque.
2. A app não chegou a ser registada, ou foi removida da rede.
3. O health check a `http://localhost:8080/` falhou, e o Orbit reverteu o
   deploy automaticamente.

Confirma sempre por dentro da rede, porque o 503 vem do FDM e não do
`server.js`:

```bash
curl -I http://localhost:8080/          # tem de dar 2xx dentro do contentor
```

Depois de lançar, a app fica disponível em:

```
https://gabriel-oliveira.app.runonflux.io
```

## Passo 3 — confirmar que está vivo

O Orbit faz health check a `http://localhost:8080/` dentro do contentor. Se o
nosso `server.js` não responder 2xx, o deploy é revertido
automaticamente. Para veres o estado:

```bash
curl -I https://gabriel-oliveira.app.runonflux.io/
curl https://gabriel-oliveira.app.runonflux.io/SHA256SUMS | sha256sum -c
```

## Passo 4 — domínio próprio (opcional)

O Flux permite apontar um domínio teu para a app, em
<https://docs.runonflux.com/fluxcloud/register-new-app/custom-domain-setup>.
Para um domínio sem registo central, a alternativa mais coerente com o
projecto é um nome `.eth` ou `.crypto` resolvido por IPFS.

---

# Espelhar no IPFS

O mesmo conjunto de ficheiros pode ser fixado no IPFS, o que dá um endereço
permanente e sem servidor:

```bash
ipfs add -r --cid-version=1 .        # devolve o CID da pasta
ipfs pin add <CID>                   # fixa o conteúdo
ipfs name publish /ipfs/<CID>        # aponta para o nome
```

Depois disso o site existe em simultâneo no Flux, num gateway IPFS
(`https://ipfs.io/ipfs/<CID>`) e em qualquer nó que o sirva. Se um
hospedeiro cair, os outros continuam. É a mesma ideia do Flux, noutra rede.

# Registar o Factweb

Se preferires a via Docker, em vez do Orbit:

1. `docker build -t gabriel-oliveira:v1 .` usando o `Dockerfile` deste
   repositório (Node 22 Alpine, porta 8080, health check incluído).
2. Enviar a imagem para um registo (`docker push`).
3. Registar a app no FluxCloud apontando para a imagem e para a porta `8080`.

É mais-controlado, mas obriga a gerir a imagem e a pagar nós com
specification própria. O Orbit faz os dois passos por ti e actualiza a cada
push.

# Licença

Ainda não há licença escolhida. Para este conteúdo, `CC BY-SA 4.0` é o mais
usual (as pessoas podem reutilizar e adaptar, com crédito). Para o código,
`AGPL-3.0` garante que qualquer servidor derivado também tem de ser aberto.
Ambas dão mais garantias de "sem backdoor" do que silêncio.

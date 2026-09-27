/**
 * Servidor de ficheiros estáticos — zero dependências.
 *
 * Porquê não usar nginx ou um pacote do npm? Porque o objectivo do site é
 * ser auditável ponta a ponta. Este ficheiro é o servidor inteiro: lê o
 * caminho pedido, resolve-o dentro da raiz do projecto, envia o ficheiro.
 * Não há pedidos de rede para lado nenhum, não há telemetria, não há
 * dependências que alguém possa actualizar sem o teu saber.
 *
 * Corre em Node (usado no deploy) e em Bun (usado no desenvolvimento):
 *   node server.js
 *   bun run server.js
 */

import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));
const PORT = Number(process.env.APP_PORT || process.env.PORT || 8080);
const HOST = process.env.HOST || "0.0.0.0";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".pdf": "application/pdf",
  ".woff2": "font/woff2",
};

// Ficheiros que existem para desenvolvimento e nao devem ser servidos.
// Um segmento comecado por ponto esta sempre bloqueado, o que cobre
// .git, .env, .nvmrc e companhia.
// Nota: server.js, package.json e SHA256SUMS ficam publicos de proposito —
// a transparencia so vale se o codigo estiver a vista de todos.
const DENY = /(^|\/)(\.[^/]*|node_modules|scripts)(\/|$)|(^|\/)README\.md$/i;


/** Mapa caminho de URL -> caminho no disco. Nunca sai da raiz do projecto. */
function toLocalPath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  } catch {
    return { error: 400 }; // percent-encoding invalido
  }

  const rel = normalize(decoded).replace(/^(\.\.[/\\])+/, "");

  // Ficheiro bloqueado responde 404, nao 403: naoconfirmamos que existe.
  if (DENY.test("/" + rel)) return { error: 404 };

  const abs = resolve(join(ROOT, rel));
  if (abs !== ROOT && !abs.startsWith(ROOT + sep)) return { error: 404 }; // path traversal

  return { path: abs };
}

async function resolveFile(abs) {
  try {
    const info = await stat(abs);
    if (info.isDirectory()) {
      const index = join(abs, "index.html");
      const indexInfo = await stat(index);
      return indexInfo.isFile() ? { path: index, size: indexInfo.size, mtime: indexInfo.mtimeMs } : null;
    }
    return info.isFile() ? { path: abs, size: info.size, mtime: info.mtimeMs } : null;
  } catch {
    return null;
  }
}

function sendError(res, status, message) {
  const body = `<!DOCTYPE html><html lang="pt"><head><meta charset="utf-8">` +
    `<title>${status}</title><style>body{background:#05070c;color:#d9e4f2;font:16px system-ui;` +
    `display:grid;place-content:center;height:100vh;margin:0}a{color:#22f2ff}</style></head>` +
    `<body><h1>${status}</h1><p>${message}</p><p><a href="/">voltar ao início</a></p></body></html>`;
  res.writeHead(status, {
    "content-type": "text/html; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    "cache-control": "no-store",
  });
  res.end(body);
}

const server = createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { allow: "GET, HEAD" });
    res.end();
    return;
  }

  const alvo = toLocalPath(req.url || "/");
  if (alvo.error) {
    sendError(res, alvo.error, alvo.error === 400 ? "Pedido inválido." : "Esta página não existe.");
    return;
  }

  const file = await resolveFile(alvo.path);
  if (!file) {
    sendError(res, 404, "Esta página não existe.");
    return;
  }

  const ext = extname(file.path).toLowerCase();
  // Ficheiros sem extensao (SHA256SUMS) sao texto, nunca binario desconhecido.
  const type = MIME[ext] || (ext === "" ? "text/plain; charset=utf-8" : "application/octet-stream");
  const etag = `W/"${file.size.toString(16)}-${Math.floor(file.mtime).toString(16)}"`;

  if (req.headers["if-none-match"] === etag) {
    res.writeHead(304, { etag });
    res.end();
    return;
  }

  res.writeHead(200, {
    "content-type": type,
    "content-length": file.size,
    etag,
    // no-cache nao significa "nunca guardar": significa "volta sempre
    // perguntar". E o ETag responde 304 em duas linhas quando nada mudou.
    // Aqui nao se usa max-age grande de proposito -- este site nao tem build,
    // o CSS e o JS sao escritos a mao, e um dia de cache significava o
    // Gabriel continuar a ver o site de ontem depois de o alterar.
    "cache-control": "no-cache",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
  });

  if (req.method === "HEAD") {
    res.end();
    return;
  }

  createReadStream(file.path)
    .on("error", () => res.destroy())
    .pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`a servir ${ROOT} em http://${HOST}:${PORT}`);
});

// Mini serveur statique pour le faux site « Atelier Nord » (démo de la preview).
// Lancement : node demo/atelier-nord/server.mjs   (port 4001, ou PORT=...)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./public/", import.meta.url));
const port = Number(process.env.PORT ?? 4001);

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index";
  if (!extname(pathname)) pathname += ".html";

  const file = normalize(join(root, pathname));
  if (!file.startsWith(root)) {
    response.writeHead(403).end("Interdit");
    return;
  }

  try {
    const body = await readFile(file);
    response.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404, { "content-type": "text/html; charset=utf-8" });
    response.end("<!doctype html><html lang=fr><body><h1>Page introuvable</h1><a href=/>Retour à l’accueil</a></body></html>");
  }
}).listen(port, () => {
  console.log(`Atelier Nord (démo) sur http://localhost:${port}`);
});

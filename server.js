const http = require("http");
const fs = require("fs");
const path = require("path");

const raiz = __dirname;
const configuracion = require("./api/config.js");

const tipos = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const cargarEnv = () => {
  const archivo = path.join(raiz, ".env");
  if (!fs.existsSync(archivo)) return;
  fs.readFileSync(archivo, "utf8")
    .split(/\r?\n/)
    .filter((linea) => linea.trim() && !linea.trim().startsWith("#"))
    .forEach((linea) => {
      const separador = linea.indexOf("=");
      if (separador === -1) return;
      const clave = linea.slice(0, separador).trim();
      const valor = linea.slice(separador + 1).trim().replace(/^["']|["']$/g, "");
      if (clave && !(clave in process.env)) process.env[clave] = valor;
    });
};

const servidor = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);

  if (url === "/api/config") return configuracion(req, res);

  const relativo = url === "/" ? "index.html" : url.replace(/^\/+/, "");
  const destino = path.join(raiz, relativo);
  const oculto = relativo.split("/").some((segmento) => segmento.startsWith("."));

  if (oculto || (!destino.startsWith(raiz + path.sep) && destino !== raiz)) {
    res.statusCode = 404;
    return res.end("No encontrado");
  }

  fs.readFile(destino, (error, contenido) => {
    if (error) {
      res.statusCode = 404;
      return res.end("No encontrado");
    }
    res.setHeader("Content-Type", tipos[path.extname(destino)] || "application/octet-stream");
    res.end(contenido);
  });
});

cargarEnv();

const puerto = process.env.PORT || 3000;
servidor.listen(puerto, () => {
  console.log(`Cuponera de Besos en http://localhost:${puerto}`);
});

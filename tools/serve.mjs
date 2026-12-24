/* Local static server: npm start, then open http://localhost:4173/ */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ROOT = resolve(process.env.SCROLLWELL_ROOT || fileURLToPath(new URL("..", import.meta.url)));
const TYPES = { ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".json":"application/json", ".webmanifest":"application/manifest+json",
  ".png":"image/png", ".svg":"image/svg+xml", ".woff2":"font/woff2", ".mp4":"video/mp4", ".webm":"video/webm", ".md":"text/plain; charset=utf-8", ".vtt":"text/vtt; charset=utf-8", ".webp":"image/webp", ".jpg":"image/jpeg" };

export function serve(port = 4173) {
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    const file = resolve(join(ROOT, path));
    if (!file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file), type = TYPES[extname(file)] || "application/octet-stream";
      const part = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ""); // Safari plays a film only from a server that can send parts of it
      if (part) { const a = +part[1], b = Math.min(part[2] ? +part[2] : body.length - 1, body.length - 1); res.writeHead(206, { "content-type":type, "cache-control":"no-store", "accept-ranges":"bytes", "content-range":`bytes ${a}-${b}/${body.length}` }).end(body.subarray(a, b + 1)); return; }
      const zip = /text|json|javascript|svg/.test(type) && /gzip/.test(req.headers["accept-encoding"] || "");
      res.writeHead(200, { "content-type":type, "cache-control":"no-store", ...(zip ? { "content-encoding":"gzip" } : {}) });
      res.end(zip ? gzipSync(body) : body);
    } catch { res.writeHead(404, { "content-type":"text/plain" }).end("Not found: " + path); }
  });
  return new Promise((ok, no) => { server.on("error", no); server.listen(port, "127.0.0.1", () => ok({ server, port:server.address().port, url:`http://localhost:${server.address().port}/` })); });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await serve(Number(process.env.PORT) || 4173);
  console.log(`ScrollWell runs at ${url}\nGallery: ${url}lab/`);
}

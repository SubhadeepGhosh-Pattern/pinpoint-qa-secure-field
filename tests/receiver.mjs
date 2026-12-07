import http from "node:http";
import { writeFileSync } from "node:fs";

const port = Number(process.argv[2] || 8765);
const outFile = process.argv[3] || `/tmp/pinpoint-qa-receiver-${port}.body`;

const server = http.createServer((req, res) => {
  if (req.method !== "POST") {
    res.writeHead(204);
    res.end();
    return;
  }
  const chunks = [];
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => {
    const body = Buffer.concat(chunks).toString("utf8");
    writeFileSync(outFile, body);
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("ok");
  });
});

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`listening 127.0.0.1:${port}\n`);
});

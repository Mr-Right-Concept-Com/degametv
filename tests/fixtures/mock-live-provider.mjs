import http from "node:http";
import { appendFileSync } from "node:fs";
const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks).toString("utf8");
  if (req.method === "POST" && req.url === "/stop") {
    appendFileSync("/tmp/wp1-provider-stop.jsonl", `${body}\n`);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ stopped: true }));
    return;
  }
  res.writeHead(404); res.end();
});
server.listen(3000, "127.0.0.1", () => process.stdout.write("mock live provider listening on 127.0.0.1:3000\n"));

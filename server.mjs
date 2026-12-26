import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { pathToFileURL } from "node:url";

export function app(key = process.env.OPENAI_API_KEY, upstream = fetch) {
  return createServer(async (req, res) => {
    const json = (code, message) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(message));
    };
    const path = req.url.split("?")[0];
    if (req.method === "GET") {
      const file = path === "/" ? "/index.html" : path;
      const mime = {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
      };
      if (file != "/index.html" && !/^\/assets\/[\w-]+\.(js|css)$/.test(file))
        return json(404, { error: "Missing resource" });
      try {
        const data = await readFile("dist" + file);
        res.writeHead(200, {
          "Content-Type": mime[extname(file)] + "; charset=utf-8",
        });
        res.end(data);
      } catch {
        json(404, { error: "Run npm run build first." });
      }
      return;
    }
    if (path != "/api/chat" || req.method !== "POST")
      return json(404, { error: "Unknown route" });
    if (
      req.headers["content-type"] !== "application/json" ||
      req.headers["sec-fetch-site"] === "cross-site"
    )
      return json(403, { error: "Invalid request" });
    let input, think;
    try {
      let raw = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        raw += part;
        if (raw.length > 200000)
          return json(413, { error: "Start a new chat to continue." });
      }
      const data = JSON.parse(raw);
      think = data.think === true;
      input = data.messages.map(({ role, content }) => {
        if (
          !["assistant", "user"].includes(role) ||
          typeof content !== "string" ||
          !content.trim()
        )
          throw Error();
        return { role, content };
      });
      if (input.at(-1)?.role !== "user") throw Error();
    } catch {
      return json(400, { error: "Invalid messages" });
    }
    if (!key)
      return json(503, {
        error:
          "Chat is offline. Configure OPENAI_API_KEY on the server to enable replies.",
      });
    const abort = new AbortController();
    res.on("close", () => abort.abort());
    try {
      const response = await upstream("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.any([abort.signal, AbortSignal.timeout(120000)]),
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-5-mini",
          input,
          store: false,
          reasoning: { effort: think ? "high" : "low" },
          tools: [{ type: "web_search" }, { type: "image_generation" }],
        }),
      });
      if (!response.ok)
        return json(502, {
          error:
            "Model request failed (" +
            response.status +
            "). Check server credentials, model access and quota.",
        });
      const { output } = await response.json();
      const text = output
        .flatMap((item) => item.content || [])
        .map((part) => part.text || part.refusal)
        .filter(Boolean)
        .join("\n");
      const image = output.find(
        (item) => item.type === "image_generation_call",
      )?.result;
      if (!text && !image) throw Error();
      json(200, { text: text || "Generated image", image });
    } catch {
      json(502, { error: "Unable to retrieve a response. Please try again." });
    }
  });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  app().listen(Number(process.env.PORT || 3000), "0.0.0.0");

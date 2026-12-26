import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "./server.mjs";
test("Chat route validates roles, passes reasoning and returns model text", async (t) => {
  let payload;
  const server = app("test", async (url, opts) => {
    payload = JSON.parse(opts.body);
    return Response.json({ output: [{ content: [{ text: "Hello" }] }] });
  });
  server.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const send = (role) =>
    fetch("http://127.0.0.1:" + server.address().port + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        think: true,
        messages: [{ role, content: "Hi" }],
      }),
    });
  assert.equal((await send("system")).status, 400);
  assert.deepEqual(await (await send("user")).json(), { text: "Hello" });
  assert.equal(payload.reasoning.effort, "high");
  assert.equal(payload.store, false);
});

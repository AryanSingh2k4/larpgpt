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
import { inspect, layers } from "./analysis.mjs";
test("local layered analysis and file headers", () => {
  assert.deepEqual(
    layers("53476b3d").map((s) => s.result),
    ["SGk=", "Hi"],
  );
  assert.match(inspect(Uint8Array.of(127, 69, 76, 70)), /^ELF/);
});
test("agent executes a tool then streams the final answer", async (t) => {
  let count = 0,
    second;
  const server = app("test", async (url, opts) => {
    count++;
    const body = JSON.parse(opts.body);
    if (count === 2) second = body.messages.at(-1);
    const delta =
      count === 1
        ? {
            tool_calls: [
              {
                index: 0,
                id: "call1",
                type: "function",
                function: {
                  name: "decodeText",
                  arguments: JSON.stringify({
                    value: "SGk=",
                    format: "Base64",
                  }),
                },
              },
            ],
          }
        : { content: "Verified" };
    const event = (delta, finish_reason = null) =>
      "data: " +
      JSON.stringify({ choices: [{ index: 0, delta, finish_reason }] }) +
      "\n\n";
    return new Response(
      event(delta) +
        event({}, count === 1 ? "tool_calls" : "stop") +
        "data: [DONE]\n\n",
      { headers: { "Content-Type": "text/event-stream" } },
    );
  });
  server.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const res = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/chat",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "Agent",
        messages: [{ role: "user", content: "SGk=" }],
      }),
    },
  );
  const output = await res.text();
  assert.match(output, /Verified/);
  assert.equal(second.role, "tool");
  assert.match(second.content, /Hi/);
});

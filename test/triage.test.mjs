import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server.mjs";

let server;
let base;

before(async () => {
  server = createApp({ log: () => {} });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

async function triage(body) {
  const response = await fetch(`${base}/api/triage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

const MANUAL = { status: "manual_review", topic: null, draft: null };

test("a normal request returns a topic and a draft", async () => {
  const { status, body } = await triage({ text: "Какая цена у тарифа «Бизнес»?" });
  assert.equal(status, 200);
  assert.equal(body.status, "ready");
  assert.equal(body.topic, "pricing");
  assert.ok(body.draft.trim().length > 0);
});

for (const [name, payload] of [
  ["empty text", { text: "" }],
  ["whitespace only", { text: "   \n\t" }],
  ["missing text", {}],
  ["text is not a string", { text: 42 }],
  ["body is null", "null"],
  ["broken JSON", "{\"text\": "],
]) {
  test(`invalid input: ${name} -> 400 invalid_input`, async () => {
    const { status, body } = await triage(payload);
    assert.equal(status, 400);
    assert.deepEqual(body, { status: "invalid_input" });
  });
}

for (const tag of ["[error]", "[bad-json]", "[bad-topic]", "[empty-draft]"]) {
  test(`model failure ${tag} -> manual_review without topic or draft`, async () => {
    const { status, body } = await triage({ text: `Где мой заказ? ${tag}` });
    assert.equal(status, 200);
    assert.deepEqual(body, MANUAL);
  });
}

test("model timeout -> manual_review within the 300 ms limit", async () => {
  const started = performance.now();
  const { status, body } = await triage({ text: "Где мой заказ? [timeout]" });
  const elapsed = performance.now() - started;
  assert.equal(status, 200);
  assert.deepEqual(body, MANUAL);
  assert.ok(elapsed < 800, `answered after ${Math.round(elapsed)} ms`);
});

test("a model that ignores the abort signal still ends in manual_review", async () => {
  const hanging = createApp({ classify: () => new Promise(() => {}), timeoutMs: 50, log: () => {} });
  await new Promise((resolve) => hanging.listen(0, "127.0.0.1", resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${hanging.address().port}/api/triage`, {
      method: "POST",
      body: JSON.stringify({ text: "Где мой заказ?" }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), MANUAL);
  } finally {
    hanging.closeAllConnections();
    await new Promise((resolve) => hanging.close(resolve));
  }
});

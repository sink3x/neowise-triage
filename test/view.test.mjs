import { test } from "node:test";
import assert from "node:assert/strict";
import { viewFor } from "../view.mjs";

test("manual_review shows a message for the manager and no draft", () => {
  const view = viewFor(200, { status: "manual_review", topic: null, draft: null });
  assert.equal(view.kind, "manual");
  assert.match(view.message, /вручную/);
  assert.equal(view.draft, "");
  assert.equal(view.topic, "");
});

test("a network or server failure is shown as manual review too", () => {
  assert.equal(viewFor(0, null).kind, "manual");
  assert.equal(viewFor(500, { status: "server_error" }).kind, "manual");
});

test("a ready answer shows the topic and the draft", () => {
  const view = viewFor(200, { status: "ready", topic: "delivery", draft: "Здравствуйте!" });
  assert.equal(view.kind, "ready");
  assert.equal(view.topic, "Доставка");
  assert.equal(view.draft, "Здравствуйте!");
});

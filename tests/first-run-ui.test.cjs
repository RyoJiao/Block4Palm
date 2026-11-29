const test = require("node:test");
const assert = require("node:assert/strict");
const { harness } = require("./editor-harness.cjs");

const settle = () => new Promise((resolve) => setImmediate(resolve));
function submit(h) {
  const button = { disabled: false };
  return h.docEvents.get("submit")({
    target: { id: "login-form", querySelector: () => button },
    preventDefault() {},
  });
}

test("first-run form confirms a password before creating a local account", async () => {
  const calls = [];
  const h = harness({ desktop: {
    accountState: async () => ({ needsSetup: true }),
    createAccount: async (...args) => {
      calls.push(args);
      return { ok: true, user: { username: args[0] } };
    },
  } });
  await settle();
  assert.match(h.doc.querySelector("#app").innerHTML, /Create account/);
  assert.doesNotMatch(h.doc.querySelector("#app").innerHTML, /class="help"|class="eyebrow"|Windows x64|version/);
  assert.match(h.doc.querySelector("#app").innerHTML, /confirm-password/);
  h.doc.querySelector("#username").value = "researcher";
  h.doc.querySelector("#password").value = "local-password";
  h.doc.querySelector("#confirm-password").value = "different-password";
  await submit(h);
  assert.equal(calls.length, 0);
  assert.match(h.doc.querySelector("#login-error").textContent, /do not match/);
  h.doc.querySelector("#confirm-password").value = "local-password";
  await submit(h);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], ["researcher", "local-password"]);
  assert.match(h.doc.querySelector("#app").innerHTML, /workspace/);
});

test("existing installations keep the sign-in form and use their existing credentials", async () => {
  let calls = 0;
  const h = harness({ desktop: {
    accountState: async () => ({ needsSetup: false }),
    login: async (username, password) => {
      calls++;
      assert.equal(username, "legacy.user");
      assert.equal(password, "legacy-password");
      return { ok: true, user: { username } };
    },
  } });
  await settle();
  for (const language of ["zh", "en", "ja", "de", "es", "fr"]) {
    h.api.setLanguage(language);
    const login = h.doc.querySelector("#app").innerHTML;
    assert.match(login, /Block4<span>Palm<\/span>/);
    assert.match(login, /for="username"/);
    assert.match(login, /for="password"/);
    assert.doesNotMatch(login, /confirm-password|class="help"|class="eyebrow"|Windows x64|kyoto|©|login-art|mini-blocks/);
    assert.equal(h.api.intro(), false);
  }
  h.api.setLanguage("en");
  h.doc.querySelector("#username").value = "legacy.user";
  h.doc.querySelector("#password").value = "legacy-password";
  await submit(h);
  assert.equal(calls, 1);
  assert.match(h.doc.querySelector("#app").innerHTML, /workspace/);
  assert.equal(h.api.getScene().objects.length, 0);
  const editor = h.doc.querySelector("#app").innerHTML;
  assert.doesNotMatch(editor, /empty-hint/);
  assert.match(editor, /id="canvas"/);
  assert.match(editor, /data-mode="building"/);
  assert.match(editor, /data-action="gallery"/);
});

test("complete-case export keeps unsaved edits and cancellation leaves no success toast", async () => {
  const { blankScene } = await import("../src/core.mjs");
  let next = { saved: false }, payload;
  const h = harness({ desktop: {
    exportCase: async (request) => { payload = request; return next; },
  } });
  h.api.start(blankScene());
  h.api.commit({ ...h.api.getScene(), name: "Changed scene" });
  const before = h.api.renderOptions();
  await h.api.action("save-case");
  assert.equal(payload.files.length, 6);
  assert.equal(h.api.renderOptions().dirty, before.dirty);
  assert.equal(h.api.renderOptions().revision, before.revision);
  assert.notEqual(h.doc.querySelector("#toast").textContent, "Case saved in subfolder:");
  next = { saved: true, folder: "changed-scene-ab12" };
  await h.api.action("save-case");
  assert.match(h.doc.querySelector("#toast").textContent, /changed-scene-ab12/);
  assert.equal(h.api.renderOptions().dirty, before.dirty);
});

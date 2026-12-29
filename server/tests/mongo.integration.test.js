import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Real MongoDB integration test against a local mongod binary (cached in
// ~/.cache/mongodb-binaries). Skips honestly if no binary is available —
// set MONGOD_PATH to point at one. Never touches any production database:
// it uses a throwaway dbpath and a dedicated test database name.
const candidates = [process.env.MONGOD_PATH, join(process.env.HOME || "", ".cache/mongodb-binaries/mongod-x64-ubuntu-7.0.24")].filter(Boolean);
const mongod = candidates.find((p) => existsSync(p));

test("MongoDB CRUD, validation, indexes, preservation", { skip: mongod ? false : "mongod binary not available" }, async () => {
  const dbpath = mkdtempSync(join(process.env.LEADLOOP_TEST_TMP || tmpdir(), "leadloop-mongo-"));
  const port = 27099;
  const proc = spawn(mongod, ["--dbpath", dbpath, "--port", String(port), "--bind_ip", "127.0.0.1", "--quiet"], { stdio: "ignore" });
  try {
    const { MongoStore } = await import("../src/store/mongoStore.js");
    const { Lead } = await import("../src/models/Lead.js");
    const store = new MongoStore(`mongodb://127.0.0.1:${port}/leadloop_test`);
    // wait for mongod
    for (let i = 0; ; i++) {
      try { await store.connect(); break; }
      catch (e) { if (i > 30) throw e; await new Promise((r) => setTimeout(r, 500)); }
    }
    const lead = { id: "mongo-1", name: "Mongo Lead", company: "Mongo Co", email: "m@example.com", source: "Website", stage: "New", value: 1000, owner: "Zain", nextFollowUp: "2026-12-30", notes: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    await store.insert(lead);
    assert.equal((await store.list()).length, 1);
    const updated = await store.update("mongo-1", { stage: "Qualified", value: 2500 });
    assert.equal(updated.stage, "Qualified");
    assert.equal(updated.name, "Mongo Lead"); // untouched fields preserved
    await assert.rejects(store.insert({ ...lead, id: "mongo-2", stage: "Bogus" }), /validation/i);
    await assert.rejects(store.insert({ ...lead }), /duplicate/i); // unique id index
    await assert.rejects(store.update("mongo-1", { value: -1 }), /validation/i);
    const indexes = await Lead.collection.indexes();
    assert.ok(indexes.some((i) => i.key.id === 1 && i.unique), "unique id index exists");
    assert.ok(indexes.some((i) => i.key.stage === 1), "stage index exists");
    assert.equal(await store.remove("mongo-1"), true);
    assert.equal((await store.list()).length, 0);
    await store.disconnect();
  } finally {
    proc.kill("SIGTERM");
    rmSync(dbpath, { recursive: true, force: true });
  }
});

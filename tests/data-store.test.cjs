const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const source = readFileSync(join(__dirname, "../extension-dist/src/data-store.js"), "utf8");

function browser() {
  const disk = { primary: null, local: {}, failOpen: false, failRead: false, failWrite: false, failRemove: false };
  let queue = Promise.resolve();
  const locks = {
    request(name, operation) {
      assert.equal(name, "x-list-curator-db");
      const result = queue.then(operation);
      queue = result.catch(() => {});
      return result;
    }
  };
  const db = {
    transaction() {
      const tx = { objectStore: () => ({
        get() {
          const req = { result: structuredClone(disk.primary) };
          queueMicrotask(() => disk.failRead ? tx.onerror() : tx.oncomplete());
          return req;
        },
        put(value) {
          queueMicrotask(() => {
            if (disk.failWrite) return tx.onabort();
            disk.primary = structuredClone(value);
            tx.oncomplete();
          });
        }
      }) };
      return tx;
    }
  };
  const indexedDB = { open() {
    const request = { result: db };
    queueMicrotask(() => disk.failOpen ? request.onerror() : request.onsuccess());
    return request;
  } };
  const local = {
    get: async () => structuredClone(disk.local),
    set: async value => Object.assign(disk.local, structuredClone(value)),
    remove: async key => {
      if (disk.failRemove) throw new Error("remove failed");
      delete disk.local[key];
    }
  };
  function tab() {
    const context = { navigator: { locks }, indexedDB, chrome: { storage: { local } } };
    vm.runInNewContext(source, context);
    return context.XListStore;
  }
  return { disk, tab };
}

test("a stale tab cannot bring back a cleared account or selection", async () => {
  const { disk, tab } = browser();
  disk.primary = { users: [{ id: "1" }], selectedIds: ["1"] };
  const a = tab(), b = tab();
  await a.load();
  const previous = await b.load();
  const cleared = a.save({ users: [], selectedIds: [] });
  await assert.rejects(b.save(previous), { code: "STALE_STATE" });
  await cleared;
  assert.equal((await b.load()).users.length, 0);
  assert.equal(disk.primary.selectedIds.length, 0);
});

test("the newest fallback survives reload and is retired after primary recovery", async () => {
  const { tab, disk } = browser();
  const a = tab();
  await a.load();
  await a.save({ users: [{ id: "1" }] });
  disk.failWrite = true;
  await a.save({ users: [] });
  const b = tab();
  assert.equal((await b.load()).users.length, 0);
  disk.failWrite = false;
  await b.save({ users: [{ id: "2" }] });
  assert.equal((await tab().load()).users[0].id, "2");
  assert.deepEqual(disk.local, {});
});

test("read errors never allow an empty state to overwrite the previous one", async () => {
  const { tab, disk } = browser();
  disk.primary = { users: [{ id: "1" }] };
  disk.failRead = true;
  const a = tab();
  await assert.rejects(a.load(), /transaction failed/);
  disk.failRead = false;
  await assert.rejects(a.save({ users: [] }), { code: "STALE_STATE" });
  assert.equal(disk.primary.users[0].id, "1");
});

test("a transient open failure does not permanently wedge storage", async () => {
  const { tab, disk } = browser();
  disk.primary = { users: [{ id: "1" }] };
  disk.failOpen = true;
  const a = tab();
  await assert.rejects(a.load(), /open failed/);
  disk.failOpen = false;
  assert.equal((await a.load()).users[0].id, "1");
  await a.save({ users: [{ id: "2" }] });
  assert.equal(disk.primary.users[0].id, "2");
});

test("fallback cleanup failure after primary commit does not fail save", async () => {
  const { tab, disk } = browser();
  const a = tab();
  await a.load();
  disk.failWrite = true;
  await a.save({ users: [{ id: "1" }] });
  disk.failWrite = false;
  disk.failRemove = true;
  await a.save({ users: [{ id: "2" }] });
  assert.equal(disk.primary.users[0].id, "2");
  assert.equal((await tab().load()).users[0].id, "2");
});

import assert = require("node:assert/strict");
import { test } from "node:test";

const {
  BaseRepository,
} = require("../dist/infrastructure/persistence/baseRepository");

function createSupabaseStub(result: { data: unknown; error: Error | null }) {
  const calls: Array<[string, ...unknown[]]> = [];
  const query = {
    select(columns: string) {
      calls.push(["select", columns]);
      return this;
    },
    order(column: string, options: unknown) {
      calls.push(["order", column, options]);
      return this;
    },
    insert(payload: unknown) {
      calls.push(["insert", payload]);
      return this;
    },
    update(payload: unknown) {
      calls.push(["update", payload]);
      return this;
    },
    eq(column: string, value: unknown) {
      calls.push(["eq", column, value]);
      return this;
    },
    single() {
      return Promise.resolve(result);
    },
    maybeSingle() {
      return Promise.resolve(result);
    },
    then(
      resolve: (value: typeof result) => unknown,
      reject?: (reason: unknown) => unknown,
    ) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };

  return {
    calls,
    client: {
      from(table: string) {
        calls.push(["from", table]);
        return query;
      },
    },
  };
}

test("base order repository selects and returns all rows", async () => {
  const orders = [{ id: "order-1" }];
  const { client, calls } = createSupabaseStub({ data: orders, error: null });
  const repository = new BaseRepository(client, "orders");

  assert.deepEqual(await repository.findAll(), orders);
  assert.deepEqual(calls, [
    ["from", "orders"],
    ["select", "*"],
    ["order", "created_at", { ascending: false }],
  ]);
});

test("base order repository propagates Supabase errors", async () => {
  const databaseError = new Error("database error");
  const { client } = createSupabaseStub({ data: null, error: databaseError });
  const repository = new BaseRepository(client, "orders");

  await assert.rejects(repository.findAll(), databaseError);
});

test("base order repository returns the updated row", async () => {
  const updatedOrder = { id: "order-1", status: "enviado" };
  const { client, calls } = createSupabaseStub({
    data: updatedOrder,
    error: null,
  });
  const repository = new BaseRepository(client, "orders");

  assert.deepEqual(
    await repository.update("order-1", { status: "enviado" }),
    updatedOrder,
  );
  assert.ok(calls.some(([method, column, value]) =>
    method === "eq" && column === "id" && value === "order-1"
  ));
});

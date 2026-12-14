import { expect, test, vi } from "vitest";
import { get, put } from "@vercel/blob";
import { read, write } from "../server/storage";

vi.mock("@vercel/blob", () => ({ get: vi.fn(), put: vi.fn() }));

test("la primera escritura del catálogo no reemplaza un archivo existente", async () => {
  get.mockResolvedValueOnce(null);
  const current = await read("catalog.json");
  await write("catalog.json", { products: [] }, current?.etag);
  expect(put).toHaveBeenLastCalledWith(
    expect.stringMatching(/catalog\.json$/),
    JSON.stringify({ products: [] }),
    expect.objectContaining({ allowOverwrite: false }),
  );
});

test("al guardar el catálogo grande usa la versión original del archivo", async () => {
  const data = { products: [{ id: "a", description: "Ejemplo".repeat(300) }] };
  get.mockImplementationOnce(async (_, opts) => ({
    stream: new Response(JSON.stringify(data)).body,
    blob: { etag: opts.headers?.["Accept-Encoding"] === "identity" ? '"v1"' : 'W/"v1"' },
  }));
  const current = await read("catalog.json");
  expect(current.data).toEqual(data);
  current.data.products.push({ id: "b" });
  await write("catalog.json", current.data, current.etag);
  expect(put).toHaveBeenLastCalledWith(
    expect.stringMatching(/catalog\.json$/),
    JSON.stringify(current.data),
    expect.objectContaining({ ifMatch: '"v1"' }),
  );
});

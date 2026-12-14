export async function api(op, body, query = {}) {
  const response = await fetch(
    "/api/shop?" + new URLSearchParams({ op, ...query }),
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const data = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(data.error || "Intenta de nuevo."), { status: response.status });
  return data;
}

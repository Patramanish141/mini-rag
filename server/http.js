export async function request(service, url, { method = 'POST', headers, body }) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) {
    console.error(service, res.status, (await res.text()).slice(0, 500));
    const err = new Error(`${service} request failed (${res.status}).`);
    err.status = res.status === 429 ? 429 : 502;
    throw err;
  }
  return res.json();
}

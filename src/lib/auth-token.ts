const encoder = new TextEncoder();
function hex(bytes: ArrayBuffer) { return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join(""); }
async function signature(payload: string, password: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)));
}
export async function makeToken(password: string) {
  const expiry = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const payload = `v1.${expiry}`;
  return `${payload}.${await signature(payload, password)}`;
}
export async function validToken(token: string | undefined, password: string | undefined) {
  if (!token || !password) return false;
  const [version, expiry, mac, extra] = token.split(".");
  if (version !== "v1" || extra || !/^\d{13}$/.test(expiry) || Number(expiry) < Date.now() || !/^[a-f0-9]{64}$/.test(mac)) return false;
  const expected = await signature(`${version}.${expiry}`, password);
  let mismatch = 0;
  for (let i = 0; i < 64; i++) mismatch |= mac.charCodeAt(i) ^ expected.charCodeAt(i);
  return mismatch === 0;
}

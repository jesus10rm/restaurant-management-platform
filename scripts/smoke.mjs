import assert from "node:assert/strict";

const origin = process.env.SMOKE_ORIGIN ?? "http://localhost:3000";
const url = new URL(origin);
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || url.protocol !== "http:") {
  throw new Error("Run smoke tests against a local demo instance.");
}
for (const [path, expected] of [
  ["/", /Bistro Demo/], ["/carta", /Crema de calabaza/], ["/menus", /Menú de temporada/],
  ["/contacto", /Horario/], ["/login", /Contraseña/], ["/robots.txt", /Disallow: \//], ["/sitemap.xml", /urlset/],
]) {
  const response = await fetch(origin + path);
  assert.equal(response.status, 200, path);
  assert.match(await response.text(), expected, path);
  console.log(path, response.status);
}
let response = await fetch(origin + "/admin/carta", { redirect: "manual" });
assert.ok([302, 303, 307, 308].includes(response.status));
assert.match(response.headers.get("location") ?? "", /\/login/);
console.log("Anonymous admin access denied");

if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const jar = new Map();
  function retain(result) {
    for (const cookie of result.headers.getSetCookie()) {
      const pair = cookie.split(";")[0];
      const i = pair.indexOf("=");
      jar.set(pair.slice(0, i), pair.slice(i + 1));
    }
  }
  const cookie = () => [...jar].map(([key, value]) => key + "=" + value).join("; ");
  response = await fetch(origin + "/api/auth/csrf");
  retain(response);
  const { csrfToken } = await response.json();
  assert.ok(csrfToken);
  response = await fetch(origin + "/api/auth/callback/credentials", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: cookie() },
    body: new URLSearchParams({
      csrfToken, email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD,
      callbackUrl: origin + "/admin/carta",
    }),
    redirect: "manual",
  });
  retain(response);
  assert.ok([302, 303, 307].includes(response.status));
  assert.ok([...jar.keys()].some(key => key.includes("session-token")), "Session token not issued");
  response = await fetch(origin + "/admin/carta", { headers: { cookie: cookie() }, redirect: "manual" });
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Crema de calabaza/);
  console.log("Authenticated admin access verified");
}

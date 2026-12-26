// Temporary E2E smoke test (deleted after run): signup -> JWT -> Express verify.
const APP = "http://localhost:3000";
const API = "http://localhost:5000";
const email = `smoke-${Date.now()}@bechedaw.test`;

async function signup(accountType){
  const res = await fetch(`${APP}/api/auth/sign-up/email`, {
    method: "POST", headers: { "Content-Type": "application/json", Origin: APP },
    body: JSON.stringify({ name: `Smoke ${accountType}`, email: accountType === "sell" ? `seller-${Date.now()}@bechedaw.test` : email, password: "Smoke123", accountType }),
  });
  const setCookie = res.headers.get("set-cookie") || "";
  console.log(`signup(${accountType}) status`, res.status);
  if (!res.ok) { console.log(await res.text()); return null; }
  const cookie = setCookie.split(",").map(c => c.split(";")[0]).filter(c => c.includes("=")).join("; ");
  return { cookie, body: await res.json().catch(() => ({})) };
}

const buyer = await signup("buyer");
const tokRes = await fetch(`${APP}/api/auth/token`, { headers: { Cookie: buyer.cookie } });
const { token } = await tokRes.json();
console.log("token status", tokRes.status, "len", token?.length);
const meRes = await fetch(`${API}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } });
const me = await meRes.json();
console.log("ME status", meRes.status, JSON.stringify({ name: me.data?.name, role: me.data?.role, sellerStatus: me.data?.sellerStatus, email: me.data?.email }));

const seller = await signup("sell");
const tok2Res = await fetch(`${APP}/api/auth/token`, { headers: { Cookie: seller.cookie } });
const { token: token2 } = await tok2Res.json();
const me2Res = await fetch(`${API}/api/users/me`, { headers: { Authorization: `Bearer ${token2}` } });
const me2 = await me2Res.json();
console.log("SELLER ME", me2Res.status, JSON.stringify({ role: me2.data?.role, sellerStatus: me2.data?.sellerStatus }));

// pending seller must NOT create listings
const catRes = await fetch(`${API}/api/categories`);
const cats = await catRes.json();
const createRes = await fetch(`${API}/api/listings`, { method: "POST", headers: { Authorization: `Bearer ${token2}`, "Content-Type": "application/json" }, body: JSON.stringify({ title: "Smoke item", description: "x", price: 100, categoryId: cats.data[0]._id, condition: "used", location: "Dhaka", images: ["https://example.com/a.jpg"] }) });
console.log("pending seller create listing status (expect 403):", createRes.status, await createRes.text());

// tampered token must fail
const badRes = await fetch(`${API}/api/users/me`, { headers: { Authorization: `Bearer ${token}x` } });
console.log("tampered token status (expect 401):", badRes.status);

// AI with buyer token
const aiRes = await fetch(`${API}/api/ai/chat`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ message: "how do I become a seller?" }) });
const ai = await aiRes.json();
console.log("AI status", aiRes.status, "reply:", String(ai.data?.reply || ai.message).slice(0, 220));

console.log("TEST_EMAILS", email);

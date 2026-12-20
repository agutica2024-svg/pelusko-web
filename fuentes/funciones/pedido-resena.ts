// Pelusko: datos mínimos de un pedido pagado para la encuesta de Reseñas de Clientes en Google.
// Recibe el id de la sesión de Stripe (solo lo conoce quien acaba de pagar) y devuelve su email.
const SK = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const SITE = "https://peluskoshop.com";
const CORS = {
  "Access-Control-Allow-Origin": SITE,
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const id = new URL(req.url).searchParams.get("s") ?? "";
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,}$/.test(id)) return json({ error: "pedido" }, 400);
  if (!SK) return json({ error: "config" }, 500);
  const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, { headers: { Authorization: `Bearer ${SK}` } });
  if (!r.ok) return json({ error: "pedido" }, 404);
  const s = await r.json();
  if (s.status !== "complete") return json({ error: "pedido" }, 404);
  // Solo si la sesión es reciente (48 h)
  if (Date.now() / 1000 - Number(s.created || 0) > 172800) return json({ error: "pedido" }, 404);
  const email = (s.customer_details?.email ?? s.customer_email ?? "").toLowerCase();
  if (!email) return json({ error: "pedido" }, 404);
  return json({ email, pais: s.customer_details?.address?.country ?? "ES" });
});

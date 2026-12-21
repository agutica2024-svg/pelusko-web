// Pelusko: cuántos quitapelos de regalo quedan.
// 9 primeros pedidos con 25 € o más en el carrito (antes de descuentos) desde el inicio de la promo.
import { createClient } from "npm:@supabase/supabase-js@2";
const INICIO = "2026-12-21T11:00:00Z"; // 21 dic 2026, 12:00 (hora de España)
const TOTAL = 9, MINIMO = 25;
const SK = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const CORS = { "Access-Control-Allow-Origin": "https://peluskoshop.com", "Access-Control-Allow-Methods": "GET, OPTIONS" };
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cache = new Map<string, number>(); // id de sesión -> importe del carrito antes de descuentos
async function carrito(id: string, total: number) {
  if (cache.has(id)) return cache.get(id)!;
  let v = total;
  if (SK) {
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, { headers: { Authorization: `Bearer ${SK}` } });
    if (r.ok) { const s = await r.json(); if (typeof s.amount_subtotal === "number") v = s.amount_subtotal / 100; }
  }
  cache.set(id, v); return v;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  // con el 10 % de PELUSKO10, un carrito de 25 € se paga a 22,50 €: se miran esos y se comprueba el carrito en Stripe
  const { data, error } = await db.from("pedidos").select("id,total").gte("fecha", INICIO).gte("total", MINIMO * 0.9 - 0.01).like("id", "cs_%").order("fecha").limit(50);
  let usados = 0;
  if (!error) for (const p of data ?? []) { if ((await carrito(p.id, Number(p.total))) >= MINIMO) usados++; if (usados >= TOTAL) break; }
  return new Response(JSON.stringify({ quedan: Math.max(0, TOTAL - usados), total: TOTAL, minimo: MINIMO }), {
    headers: { ...CORS, "content-type": "application/json", "cache-control": "public, max-age=60" },
  });
});

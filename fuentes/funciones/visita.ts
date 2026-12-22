// Pelusko: contador propio de visitas (sin cookies). Guarda página, origen, dispositivo,
// zona aproximada (comunidad/provincia y ciudad) y si añaden al carrito. La IP NO se guarda.
import { createClient } from "npm:@supabase/supabase-js@2";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "https://peluskoshop.com", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
const cache = new Map<string, { p: string; c: string; t: number }>();
const cut = (s: unknown, n: number) => String(s ?? "").slice(0, n);
async function zona(ip: string) {
  if (!ip) return { p: "", c: "", t: 0 };
  const h = cache.get(ip); if (h && Date.now() - h.t < 3600000) return h;
  let p = "", c = "";
  try {
    const r = await fetch(`https://ipapi.co/${ip}/json/`, { signal: AbortSignal.timeout(1500), headers: { "user-agent": "pelusko-visitas" } });
    if (r.ok) { const j = await r.json(); if (!j.error && j.country_code) { p = j.country_code === "ES" ? (j.region || "") : (j.country_name || "Extranjero"); c = j.country_code === "ES" ? (j.city || "") : ""; } }
  } catch { /* sin zona */ }
  if (!p) try {
    const r = await fetch(`https://ipwho.is/${ip}`, { signal: AbortSignal.timeout(1500) });
    if (r.ok) { const j = await r.json(); if (j.success) { p = j.country_code === "ES" ? (j.region || "") : (j.country || "Extranjero"); c = j.country_code === "ES" ? (j.city || "") : ""; } }
  } catch { /* sin zona */ }
  const v = { p: cut(p, 60), c: cut(c, 60), t: Date.now() };
  if (cache.size > 5000) cache.clear(); cache.set(ip, v); return v;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return new Response("ok", { headers: CORS });
  try {
    const b = JSON.parse(await req.text());
    const tipo = ["visita", "carrito", "pago"].includes(b.tipo) ? b.tipo : "visita";
    const disp = ["movil", "tablet", "ordenador"].includes(b.disp) ? b.disp : "ordenador";
    const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    const z = await zona(ip);
    await db.from("visitas").insert({ ruta: cut(b.ruta || "/", 200), origen: cut(b.origen || "directo", 40).toLowerCase(), disp, tipo,
      producto: cut(b.producto, 120) || null, provincia: z.p || null, ciudad: z.c || null });
  } catch { /* nunca romper la web */ }
  return new Response(null, { status: 204, headers: CORS });
});

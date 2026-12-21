// Pelusko: cuántos quitapelos de regalo quedan (9 primeros pedidos de 25 € o más desde el inicio de la promo).
import { createClient } from "npm:@supabase/supabase-js@2";
const INICIO = "2026-12-21T11:00:00Z"; // 21 dic 2026, 12:00 (hora de España)
const TOTAL = 9, MINIMO = 25;
const CORS = { "Access-Control-Allow-Origin": "https://peluskoshop.com", "Access-Control-Allow-Methods": "GET, OPTIONS" };
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const { count, error } = await db.from("pedidos").select("id", { count: "exact", head: true })
    .gte("fecha", INICIO).gte("total", MINIMO).like("id", "cs_%");
  const usados = error ? 0 : (count ?? 0);
  return new Response(JSON.stringify({ quedan: Math.max(0, TOTAL - usados), total: TOTAL, minimo: MINIMO }), {
    headers: { ...CORS, "content-type": "application/json", "cache-control": "public, max-age=60" },
  });
});

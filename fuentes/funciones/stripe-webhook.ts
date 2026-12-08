// Pelusko: guarda en Supabase los pedidos pagados (carrito, enlaces de pago y renovaciones de suscripción)
import { createClient } from "npm:@supabase/supabase-js@2";

const WHSEC = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

// enlace de pago -> producto (se rellena con los enlaces de la tienda)
const PRODUCTOS: Record<string, string> = {
 "plink_1UkRVTPMiA1ggEfiKmHuapx9": "Cuerda de algodón 4 nudos (55 cm)",
 "plink_1UkRUwPMiA1ggEfiUOMJhoCu": "Peluche oso Huggi (38 × 17 cm)",
 "plink_1UkRUJPMiA1ggEfiVIxMdONU": "Bebedero de viaje (250 ml)",
 "plink_1UkRTePMiA1ggEfiJHNW7Mh1": "Manta flannel beige (60 × 50 cm)",
 "plink_1UkRT1PMiA1ggEfiSutsW7yJ": "Cepillo doble de bambú (23 × 7 cm)",
 "plink_1UkRSNPMiA1ggEfitVKvgS1l": "Iglú Louise (40 × 40 × 40 cm)",
 "plink_1UkRRjPMiA1ggEfirkz5rybE": "Casita cubo Frida malva (33 × 33 × 33 cm)",
 "plink_1UkRR5PMiA1ggEfiDBOlpwwe": "Cojín cueva antiestrés (50 × 50 × 11 cm)",
 "plink_1UkRQRPMiA1ggEfi6dHLWger": "Cuna Misi antiestrés beige (47 × 47 × 25 cm)",
 "plink_1UkRPnPMiA1ggEfiBGchJKY7": "Cama donut de pana · Gris (52 × 52 × 13 cm)",
 "plink_1UkRPAPMiA1ggEfikegCOZQe": "Cama donut de pana · Malva (52 × 52 × 13 cm)",
 "plink_1UkROWPMiA1ggEfi0vQECv39": "Pack juguetes para gatos (Ratón + bola de premios + hierba 70 g)",
 "plink_1UkRNrPMiA1ggEfiLf5DRjaa": "Rascador túnel Square gris (30 × 30 × 28 cm)",
 "plink_1UkRNCPMiA1ggEfilCMHSOeM": "Rascador poste Sole beige (30 × 30 × 45 cm)",
 "plink_1UkRMZPMiA1ggEfiC3Z5ZxD6": "Rascador de cartón con catnip (50 × 13 × 6 cm)",
 "plink_1UkRLuPMiA1ggEfi15SsnT93": "Comedero Sensibowl para gatos (210 ml)",
 "plink_1UkRLGPMiA1ggEfiCuJlsGvI": "Comedero de acero con tornillos (21 cm)",
 "plink_1UkRKbPMiA1ggEfiS0ZFufPs": "Comedero lento Sensibowl Slomo (950 ml)",
 "plink_1UkRJxPMiA1ggEfi5mzl9E0h": "Comedero antiestrés 4 en 1 (30 × 20 × 4 cm)",
 "plink_1UkRJMPMiA1ggEfiLqkTctSb": "Alfombra de lamer · gato (18 × 16 cm)",
 "plink_1UkRIiPMiA1ggEfiHiWo4u1X": "Alfombra de lamer · perro (21,5 × 15 cm)",
 "plink_1UkRI6PMiA1ggEfibCBmZsrM": "Cama donut antiestrés · Antracita (65 × 65 × 15 cm)",
 "plink_1UkRHUPMiA1ggEfiBaqImSYO": "Cama donut antiestrés · Gris perla (65 × 65 × 15 cm)",
 "plink_1UkRGsPMiA1ggEfifjtkRQ79": "Cama donut antiestrés · Lila (65 × 65 × 15 cm)",
 "plink_1UkRG5PMiA1ggEfivtfSGKZO": "Cama donut antiestrés · Turquesa (65 × 65 × 15 cm)",
 "plink_1UkREzPMiA1ggEfigGnUN9Ov": "Cama donut antiestrés · Rosa (65 × 65 × 15 cm)",
 "plink_1UkREHPMiA1ggEfiIFFI7fsY": "Cuna Confort verde de topitos (84 × 69 × 23 cm)",
 "plink_1UkRDSPMiA1ggEfiyIikMD7q": "Cuna Confort Grasse de rayas (84 × 69 cm)",
 "plink_1UkRBdPMiA1ggEfiH2tmbLfi": "Cuna Confort Grasse de rayas (74 × 60 cm)",
 "plink_1UkRAgPMiA1ggEfi8IAJzIhL": "Cuna Gulliver gris geométrica (74 × 60 × 21 cm)",
 "plink_1UkR9JPMiA1ggEfiCbFAqDOa": "Cuna Beti beige estampada (60 × 45 × 14 cm)"
};

async function firmaValida(body: string, cabecera: string | null): Promise<boolean> {
  if (!WHSEC || !cabecera) return false;
  const partes = Object.fromEntries(cabecera.split(",").map((p) => p.split("=") as [string, string]));
  const t = partes["t"];
  const v1s = cabecera.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !v1s.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(WHSEC), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${body}`));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return v1s.some((v) => v.length === hex.length && v === hex);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const body = await req.text();
  if (!(await firmaValida(body, req.headers.get("stripe-signature")))) {
    return new Response("firma no válida", { status: 400 });
  }
  const ev = JSON.parse(body);
  let pedido: Record<string, unknown> | null = null;
  const dir = (a: any) => [a?.line1, a?.line2, [a?.postal_code, a?.city].filter(Boolean).join(" "), a?.state].filter(Boolean).join(", ") || null;
  if (ev.type === "checkout.session.completed") {
    const s = ev.data.object;
    const cd = s.customer_details ?? {};
    const sh = s.collected_information?.shipping_details ?? s.shipping_details ?? {};
    pedido = {
      id: s.id,
      email: (cd.email ?? s.customer_email ?? "").toLowerCase(),
      fecha: new Date((s.created ?? ev.created) * 1000).toISOString(),
      productos: PRODUCTOS[s.payment_link] ?? s.metadata?.productos ?? "Pedido Pelusko",
      total: (s.amount_total ?? 0) / 100,
      estado: "Pagado",
      nombre: sh.name ?? cd.name ?? null,
      telefono: cd.phone ?? null,
      direccion: dir(sh.address ?? cd.address),
    };
  } else if (ev.type === "invoice.paid") {
    // renovación mensual de una suscripción (el primer cobro ya llega como checkout)
    const inv = ev.data.object;
    if (inv.billing_reason !== "subscription_cycle") return new Response("ignorado");
    const lineas = (inv.lines?.data ?? []).map((l: any) => `${l.quantity ?? 1}× ${l.description ?? ""}`).join(" | ");
    const sh = inv.customer_shipping ?? {};
    pedido = {
      id: inv.id,
      email: (inv.customer_email ?? "").toLowerCase(),
      fecha: new Date((inv.created ?? ev.created) * 1000).toISOString(),
      productos: ("Suscripción: " + lineas).slice(0, 900),
      total: (inv.amount_paid ?? 0) / 100,
      estado: "Pagado",
      nombre: sh.name ?? inv.customer_name ?? null,
      telefono: sh.phone ?? inv.customer_phone ?? null,
      direccion: dir(sh.address ?? inv.customer_address),
    };
  } else {
    return new Response("ignorado");
  }
  const r = await db.from("pedidos").upsert(pedido, { onConflict: "id", ignoreDuplicates: true });
  if (r.error) return new Response("error: " + r.error.message, { status: 500 });
  return new Response("guardado");
});

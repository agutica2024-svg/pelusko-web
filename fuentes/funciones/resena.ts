// Pelusko: recibe una reseña de producto. Solo se guarda si ese correo compró ese producto,
// y se guarda sin publicar (aprobada = false) hasta que la tienda la apruebe.
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://peluskoshop.com";
const CORS = {
  "Access-Control-Allow-Origin": SITE,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const GRACIAS = "¡Gracias! Si tu correo corresponde a una compra de este producto, revisaremos tu opinión y la publicaremos en unos días.";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });
}
// Nombres con los que se cobran los productos (los mismos que usa la función checkout)
const CAT: Record<string, string> = {"c01": "Pienso perro adulto · Pollo", "c02": "Pienso perro adulto · Cordero", "c03": "Pienso perro adulto · Salmón", "c04": "Pienso cachorro", "c05": "Pienso perro esterilizado y senior", "c06": "Pienso perro mini · Cordero", "c07": "Pienso gato adulto", "c08": "Pienso gato esterilizado", "c09": "Pienso gatito (kitten)", "c10": "Comida húmeda perro · Pack 6 latas", "c11": "Comida húmeda gato · Pack 12 sobres", "s01": "Orejas de conejo naturales · Pack 3", "s02": "Pulmón de vacuno · Pack 3", "s03": "Patas de pollo · Pack 2", "s04": "Tráquea de ternera · Pack 2", "s05": "Alas de pollo · Pack 3", "s06": "Tiras de salmón y bacalao · Pack 3", "s07": "Tiras de pollo 500 g", "j01": "Pack mordedores para perro", "j02": "Pack para lanzar y jugar", "j03": "Peluche conejo Huggi + 3 pelotas", "j04": "Pack cañas para gatos", "j05": "Pack pelotas para gatos", "b01": "Colchón Paw gris", "b02": "Colchoneta Roma geométrica", "b03": "Colchón Nico gris", "b04": "Colchón antiestrés Master", "b05": "Cuna Cosmo Frida malva", "b06": "Cuna desenfundable turquesa", "b07": "Cuna Valle gris", "g01": "Casita cubo gris", "g02": "Casita cubo azul Piscis", "g03": "Casita cubo vichy borreguillo", "g04": "Casita cubo Hadid", "g06": "Cuna Misi de pana beige", "l01": "Champú antiolor", "l02": "Champú muy suave para gatos", "l03": "Espuma seca perros y gatos", "l04": "Kit ojos, oídos y dientes", "l05": "Toalla de microfibra", "l06": "Arena aglomerante sin aroma 10 L", "l07": "Limpiador de orines + manopla", "w01": "Arnés Confort Leo", "w02": "Arnés Confort Game", "w03": "Arnés Confort gris jaspeado", "w04": "Correa acolchada gris jaspeado", "w05": "Correa de nylon Leo", "w06": "Correa de nylon Game", "w07": "Bolsas para cacas biodegradables · 160", "w08": "Portabolsas + 80 bolsas", "p01": "Cuna Beti beige estampada", "p02": "Cuna Gulliver gris geométrica", "p03": "Cuna Confort Grasse de rayas", "p04": "Cuna Confort verde de topitos", "p05": "Cama donut antiestrés", "p20": "Cama donut de pana", "p22": "Cuna Misi antiestrés beige", "p23": "Cojín cueva antiestrés", "p10": "Alfombra de lamer · perro", "p11": "Alfombra de lamer · gato", "p12": "Comedero antiestrés 4 en 1", "p13": "Comedero lento Sensibowl Slomo", "p14": "Comedero de acero con tornillos", "p15": "Comedero Sensibowl para gatos · Pack 2", "p16": "Rascador de cartón con catnip", "p17": "Rascador poste Sole beige", "p18": "Rascador túnel Square", "p19": "Pack juguetes para gatos", "p24": "Casita cubo Frida malva", "p25": "Iglú Louise", "p26": "Cepillo doble de bambú", "p27": "Manta flannel beige", "p28": "Bebedero de viaje", "p29": "Peluche oso Huggi", "p30": "Cuerda de algodón 4 nudos"};
let nombres: Record<string, string> | null = null;
async function nombreDe(id: string) {
  if (CAT[id]) return CAT[id];
  if (!nombres) {
    const r = await fetch(`${SITE}/productos.json`);
    const all = r.ok ? await r.json() : [];
    nombres = {};
    for (const p of all) if (p?.id && p?.nombre) nombres[p.id] = String(p.nombre);
  }
  return nombres[id] ?? "";
}
function compro(productos: string, nombre: string) {
  const n = nombre.toLowerCase();
  return String(productos || "").replace(/^Suscripción:\s*/i, "").split("|").some((l) => {
    const t = l.trim().replace(/^\d+\s*×\s*/, "").toLowerCase();
    return t === n || t.startsWith(n + " ");
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "método" }, 405);
  let b: any;
  try { b = await req.json(); } catch { return json({ error: "datos" }, 400); }
  const producto = String(b?.producto ?? "").slice(0, 20);
  const email = String(b?.email ?? "").trim().toLowerCase();
  const nombre = String(b?.nombre ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
  const texto = String(b?.texto ?? "").trim().slice(0, 800);
  const estrellas = Math.round(Number(b?.estrellas));
  if (!/^[a-z0-9-]{2,20}$/i.test(producto) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Revisa el correo." }, 400);
  if (nombre.length < 2) return json({ error: "Escribe tu nombre (como quieres que aparezca)." }, 400);
  if (!(estrellas >= 1 && estrellas <= 5)) return json({ error: "Elige de 1 a 5 estrellas." }, 400);
  if (texto.length < 10) return json({ error: "Cuéntanos un poco más (mínimo 10 letras)." }, 400);

  const pn = await nombreDe(producto);
  if (!pn) return json({ ok: true, mensaje: GRACIAS });
  const { data: peds } = await db.from("pedidos").select("id, productos").eq("email", email).limit(100);
  const ped = (peds ?? []).find((p: any) => compro(p.productos, pn));
  if (ped) {
    await db.from("resenas").upsert(
      { producto_id: producto, pedido_id: ped.id, email, nombre, estrellas, texto },
      { onConflict: "email,producto_id", ignoreDuplicates: true },
    );
  }
  return json({ ok: true, mensaje: GRACIAS });
});

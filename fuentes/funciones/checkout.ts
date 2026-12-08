// Pelusko: crea el pago de Stripe a partir del carrito de la web.
// Los precios salen de este catálogo (no del navegador), así nadie puede cambiarlos.
const SK = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const SITE = "https://peluskoshop.com";
const CORS = {
  "Access-Control-Allow-Origin": SITE,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};
// id -> { n: nombre, o: opciones (color, sabor…), v: [[talla, céntimos, céntimos suscripción]] }
const CAT: Record<string, { n: string; o: string[] | null; v: [string, number | null, number | null][] }> = {"c01": {"n": "Pienso perro adulto · Pollo", "o": null, "v": [["3 kg", 1699, 1599], ["12 kg", 4099, 3999]]}, "c02": {"n": "Pienso perro adulto · Cordero", "o": null, "v": [["3 kg", 1699, 1599], ["12 kg", 4099, 3999]]}, "c03": {"n": "Pienso perro adulto · Salmón", "o": null, "v": [["3 kg", 1699, 1599], ["12 kg", 4099, 3999]]}, "c04": {"n": "Pienso cachorro", "o": null, "v": [["3 kg", 1799, 1699], ["15 kg", 4799, 4699]]}, "c05": {"n": "Pienso perro esterilizado y senior", "o": null, "v": [["3 kg", 1699, 1599], ["12 kg", 3899, 3799]]}, "c06": {"n": "Pienso perro mini · Cordero", "o": null, "v": [["2 kg", 1499, 1399]]}, "c07": {"n": "Pienso gato adulto", "o": null, "v": [["2 kg", 1499, 1399], ["7 kg", 2999, 2899]]}, "c08": {"n": "Pienso gato esterilizado", "o": null, "v": [["2 kg", 1499, 1399], ["7 kg", 2999, 2899]]}, "c09": {"n": "Pienso gatito (kitten)", "o": null, "v": [["2 kg", 1499, 1399]]}, "c10": {"n": "Comida húmeda perro · Pack 6 latas", "o": ["Conejo", "Cordero", "Salmón"], "v": [["6 × 400 g", 2099, 1999]]}, "c11": {"n": "Comida húmeda gato · Pack 12 sobres", "o": ["Esterilizado", "Kitten"], "v": [["12 × 85 g", 1699, 1599]]}, "s01": {"n": "Orejas de conejo naturales · Pack 3", "o": null, "v": [["3 × 100 g", 1699, null]]}, "s02": {"n": "Pulmón de vacuno · Pack 3", "o": null, "v": [["3 × 100 g", 1599, null]]}, "s03": {"n": "Patas de pollo · Pack 2", "o": null, "v": [["2 × 250 g", 1599, null]]}, "s04": {"n": "Tráquea de ternera · Pack 2", "o": null, "v": [["2 × 250 g", 1699, null]]}, "s05": {"n": "Alas de pollo · Pack 3", "o": null, "v": [["3 × 100 g", 1699, null]]}, "s06": {"n": "Tiras de salmón y bacalao · Pack 3", "o": null, "v": [["3 × 150 g", 1899, null]]}, "s07": {"n": "Tiras de pollo 500 g", "o": null, "v": [["500 g", 1899, null]]}, "j01": {"n": "Pack mordedores para perro", "o": null, "v": [["3 juguetes", 2399, null]]}, "j02": {"n": "Pack para lanzar y jugar", "o": null, "v": [["5 juguetes", 2199, null]]}, "j03": {"n": "Peluche conejo Huggi + 3 pelotas", "o": null, "v": [["Pack", 1899, null]]}, "j04": {"n": "Pack cañas para gatos", "o": null, "v": [["3 juguetes", 1599, null]]}, "j05": {"n": "Pack pelotas para gatos", "o": null, "v": [["4 juguetes", 1599, null]]}, "b01": {"n": "Colchón Paw gris", "o": null, "v": [["80 × 60 cm · perro mediano", 2299, null], ["100 × 70 cm · perro grande", 3899, null]]}, "b02": {"n": "Colchoneta Roma geométrica", "o": null, "v": [["80 × 60 cm · perro mediano", 2399, null], ["100 × 70 cm · perro grande", 3399, null]]}, "b03": {"n": "Colchón Nico gris", "o": null, "v": [["80 × 60 cm · perro mediano", 2599, null], ["100 × 70 cm · perro grande", 3699, null]]}, "b04": {"n": "Colchón antiestrés Master", "o": null, "v": [["80 × 60 cm · perro mediano", 2999, null], ["100 × 70 cm · perro grande", 3899, null]]}, "b05": {"n": "Cuna Cosmo Frida malva", "o": null, "v": [["55 × 46 cm · perro pequeño", 3999, null], ["65 × 50 cm · pequeño-mediano", 4599, null], ["74 × 60 cm · mediano", 5499, null]]}, "b06": {"n": "Cuna desenfundable turquesa", "o": null, "v": [["50 × 38 cm · gato o perro mini", 4499, null], ["62 × 50 cm · perro pequeño", 5099, null], ["74 × 60 cm · pequeño-mediano", 6599, null], ["84 × 69 cm · mediano", 7999, null], ["100 × 80 cm · grande", 9399, null]]}, "b07": {"n": "Cuna Valle gris", "o": null, "v": [["48 × 48 cm", 4399, null]]}, "g01": {"n": "Casita cubo gris", "o": null, "v": [["33 × 33 × 33 cm", 3699, null]]}, "g02": {"n": "Casita cubo azul Piscis", "o": null, "v": [["33 × 33 × 33 cm", 3699, null]]}, "g03": {"n": "Casita cubo vichy borreguillo", "o": null, "v": [["33 × 33 × 33 cm", 4399, null]]}, "g04": {"n": "Casita cubo Hadid", "o": null, "v": [["33 × 33 × 33 cm", 4299, null]]}, "g06": {"n": "Cuna Misi de pana beige", "o": null, "v": [["47 × 47 cm · gato", 4499, null], ["55 × 55 cm · gato grande", 4799, null]]}, "l01": {"n": "Champú antiolor", "o": null, "v": [["300 ml", 1399, null], ["1 litro", 1899, null]]}, "l02": {"n": "Champú muy suave para gatos", "o": null, "v": [["300 ml", 1499, null]]}, "l03": {"n": "Espuma seca perros y gatos", "o": null, "v": [["200 ml", 1499, null]]}, "l04": {"n": "Kit ojos, oídos y dientes", "o": null, "v": [["Kit", 1699, null]]}, "l05": {"n": "Toalla de microfibra", "o": null, "v": [["40 × 60 cm", 1399, null]]}, "l06": {"n": "Arena aglomerante sin aroma 10 L", "o": null, "v": [["10 litros", 2199, 2099]]}, "l07": {"n": "Limpiador de orines + manopla", "o": null, "v": [["Pack", 1499, null]]}, "w01": {"n": "Arnés Confort Leo", "o": null, "v": [["T1 · cuello 22-23 cm", 1799, null], ["T2 · cuello 25-27 cm", 1799, null], ["T3 · cuello 30-32 cm", 1799, null], ["T4 · cuello 35-37 cm", 1899, null], ["T5 · cuello 40-42 cm", 1899, null], ["T6 · cuello 45-47 cm", 1999, null], ["T7 · cuello 50-52 cm", 2099, null]]}, "w02": {"n": "Arnés Confort Game", "o": null, "v": [["T1 · cuello 22-23 cm", 1799, null], ["T2 · cuello 25-27 cm", 1799, null], ["T3 · cuello 30-32 cm", 1799, null], ["T4 · cuello 35-37 cm", 1899, null], ["T5 · cuello 40-42 cm", 1899, null], ["T6 · cuello 45-47 cm", 1899, null], ["T7 · cuello 50-52 cm", 2099, null]]}, "w03": {"n": "Arnés Confort gris jaspeado", "o": null, "v": [["T1 · cuello 22-23 cm", 2299, null], ["T2 · cuello 25-27 cm", 2299, null], ["T3 · cuello 30-32 cm", 2299, null], ["T4 · cuello 35-37 cm", 2599, null], ["T5 · cuello 40-42 cm", 2599, null], ["T6 · cuello 45-47 cm", 2599, null], ["T7 · cuello 50-52 cm", 2799, null]]}, "w04": {"n": "Correa acolchada gris jaspeado", "o": null, "v": [["100 × 2 cm", 2099, null]]}, "w05": {"n": "Correa de nylon Leo", "o": null, "v": [["120 × 1,5 cm · perro pequeño", 1399, null], ["100 × 2 cm · perro mediano", 1399, null], ["80 × 2,5 cm · perro grande", 1499, null]]}, "w06": {"n": "Correa de nylon Game", "o": null, "v": [["120 × 1,5 cm · perro pequeño", 1399, null], ["100 × 2 cm · perro mediano", 1399, null], ["80 × 2,5 cm · perro grande", 1499, null]]}, "w07": {"n": "Bolsas para cacas biodegradables · 160", "o": null, "v": [["160 bolsas", 1299, 1199]]}, "w08": {"n": "Portabolsas + 80 bolsas", "o": null, "v": [["Pack", 1499, null]]}, "p01": {"n": "Cuna Beti beige estampada", "o": null, "v": [["50 × 38 cm · gato o perro mini", 2399, null], ["60 × 45 cm · perro pequeño", 2599, null], ["70 × 50 cm · pequeño-mediano", 3099, null], ["85 × 60 cm · mediano", 4199, null]]}, "p02": {"n": "Cuna Gulliver gris geométrica", "o": null, "v": [["55 × 46 cm · perro pequeño", 3299, null], ["65 × 50 cm · pequeño-mediano", 3799, null], ["74 × 60 cm · mediano", 4499, null]]}, "p03": {"n": "Cuna Confort Grasse de rayas", "o": null, "v": [["50 × 38 cm · gato o perro mini", 3999, null], ["62 × 50 cm · perro pequeño", 5099, null], ["74 × 60 cm · pequeño-mediano", 6399, null], ["84 × 69 cm · mediano", 8399, null], ["100 × 80 cm · grande", 10499, null]]}, "p04": {"n": "Cuna Confort verde de topitos", "o": null, "v": [["62 × 50 cm · perro pequeño", 4099, null], ["74 × 60 cm · pequeño-mediano", 5099, null], ["84 × 69 cm · mediano", 6699, null], ["100 × 80 cm · grande", 8399, null]]}, "p05": {"n": "Cama donut antiestrés", "o": ["Rosa", "Turquesa", "Lila", "Antracita", "Marrón", "Beige"], "v": [["52 × 52 cm · gato o perro mini", 2999, null], ["65 × 65 cm · perro pequeño", 3999, null], ["85 × 85 cm · perro mediano", 6099, null]]}, "p20": {"n": "Cama donut de pana", "o": ["Malva", "Gris", "Beige"], "v": [["52 × 52 cm · gato o perro mini", 3199, null], ["65 × 65 cm · perro pequeño", 4399, null], ["85 × 85 cm · perro mediano", 6599, null]]}, "p22": {"n": "Cuna Misi antiestrés beige", "o": null, "v": [["47 × 47 cm · gato o perro mini", 3799, null], ["55 × 55 cm · gato grande o perro pequeño", 3999, null]]}, "p23": {"n": "Cojín cueva antiestrés", "o": null, "v": [["50 × 50 cm · gato o perro mini", 2999, null]]}, "p10": {"n": "Alfombra de lamer · perro", "o": null, "v": [["21,5 × 15 cm · gris", 1399, null]]}, "p11": {"n": "Alfombra de lamer · gato", "o": null, "v": [["18 × 16 cm · lila", 1399, null]]}, "p12": {"n": "Comedero antiestrés 4 en 1", "o": null, "v": [["30 × 20 × 4 cm · gris", 2299, null]]}, "p13": {"n": "Comedero lento Sensibowl Slomo", "o": null, "v": [["950 ml · blanco", 1999, null], ["950 ml · negro", 1999, null]]}, "p14": {"n": "Comedero de acero con tornillos", "o": null, "v": [["21 cm", 1599, null]]}, "p15": {"n": "Comedero Sensibowl para gatos · Pack 2", "o": null, "v": [["2 × 210 ml", 1399, null]]}, "p16": {"n": "Rascador de cartón con catnip", "o": null, "v": [["50 × 13 × 6 cm", 1499, null]]}, "p17": {"n": "Rascador poste Sole beige", "o": null, "v": [["30 × 30 × 45 cm", 2999, null]]}, "p18": {"n": "Rascador túnel Square", "o": ["Gris", "Beige"], "v": [["30 × 30 × 28 cm", 4899, null]]}, "p19": {"n": "Pack juguetes para gatos", "o": null, "v": [["Ratón + bola de premios + caña", 1599, null]]}, "p24": {"n": "Casita cubo Frida malva", "o": null, "v": [["33 × 33 × 33 cm", 3999, null]]}, "p25": {"n": "Iglú Louise", "o": null, "v": [["40 × 40 × 40 cm", 4699, null]]}, "p26": {"n": "Cepillo doble de bambú", "o": null, "v": [["Pequeño 20 × 6 cm", 1599, null], ["Grande 23 × 7 cm", 1699, null]]}, "p27": {"n": "Manta flannel beige", "o": null, "v": [["60 × 50 cm", 1499, null], ["75 × 60 cm", 1599, null], ["100 × 70 cm · perro grande", 1799, null]]}, "p28": {"n": "Bebedero de viaje", "o": null, "v": [["250 ml", 1399, null], ["500 ml", 1499, null]]}, "p29": {"n": "Peluche oso Huggi", "o": null, "v": [["38 × 17 cm", 1599, null]]}, "p30": {"n": "Cuerda de algodón 4 nudos", "o": null, "v": [["55 cm", 1399, null]]}};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "método" }, 405);
  if (!SK) return json({ error: "Falta la clave de Stripe" }, 500);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "carrito no válido" }, 400); }
  const items = Array.isArray(body?.items) ? body.items.slice(0, 40) : [];
  if (!items.length) return json({ error: "carrito vacío" }, 400);

  const f = new URLSearchParams();
  const resumen: string[] = [];
  let hayRecurrente = false;
  try { items.forEach((it: any, i: number) => {
    const p = CAT[String(it.id)];
    const v = p?.v[Number(it.v)];
    const q = Math.max(1, Math.min(20, Math.floor(Number(it.q) || 1)));
    if (!p || !v || !v[1]) throw new Error("producto");
    const opt = p.o ? (p.o.includes(String(it.o)) ? String(it.o) : p.o[0]) : "";
    const sub = Boolean(it.s) && v[2] != null;
    const nombre = [p.n, v[0], opt].filter(Boolean).join(" · ") + (sub ? " · suscripción mensual" : "");
    f.set(`line_items[${i}][quantity]`, String(q));
    f.set(`line_items[${i}][price_data][currency]`, "eur");
    f.set(`line_items[${i}][price_data][unit_amount]`, String(sub ? v[2] : v[1]));
    f.set(`line_items[${i}][price_data][product_data][name]`, nombre);
    if (sub) { f.set(`line_items[${i}][price_data][recurring][interval]`, "month"); hayRecurrente = true; }
    resumen.push(`${q}× ${nombre}`);
  }); } catch { return json({ error: "Hay un producto del carrito que ya no está disponible" }, 400); }
  f.set("mode", hayRecurrente ? "subscription" : "payment");
  f.set("locale", "es");
  f.set("allow_promotion_codes", "true");
  f.set("shipping_address_collection[allowed_countries][0]", "ES");
  f.set("phone_number_collection[enabled]", "true");
  f.set("success_url", `${SITE}/gracias/?pedido={CHECKOUT_SESSION_ID}`);
  f.set("cancel_url", `${SITE}/tienda/#carrito`);
  const txt = resumen.join(" | ").slice(0, 490);
  f.set("metadata[productos]", txt);
  if (hayRecurrente) f.set("subscription_data[metadata][productos]", txt);
  else f.set("customer_creation", "always");
  const email = String(body?.email ?? "").trim();
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) f.set("customer_email", email);

  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${SK}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: f,
  });
  const s = await r.json();
  if (!r.ok) { console.error(s); return json({ error: "No se ha podido crear el pago" }, 502); }
  return json({ url: s.url });
});

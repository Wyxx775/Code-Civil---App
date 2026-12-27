const env = (k: string) => Deno.env.get(k) ?? "";
const ORIGIN = env("ORIGIN");
const headers = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Vary": "Origin"
};
const BASE = "Tu es un assistant dédié uniquement au Code civil français. Refuse poliment tout autre sujet. Ne donne pas de conseil juridique personnalisé. Ne cite le texte d'un article que s'il t'est fourni, jamais de mémoire.";
const MODES: Record<string, string> = {
  trouver: "Réponds uniquement par les numéros des articles les plus pertinents (6 maximum), séparés par des virgules.",
  expliquer: "Explique l'article fourni en français simple, 5 phrases maximum, avec un exemple, sans ajouter de règle.",
  discuter: "Réponds clairement et brièvement, en indiquant les numéros d'articles sous la forme « article 1240 »."
};
Deno.serve(async (req) => {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...headers, "Content-Type": "application/json" }
  });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST" || !ORIGIN || req.headers.get("Origin") !== ORIGIN) return json({ error: "Origine ou méthode refusée." }, 403);
  const payload = await req.json().catch(() => null);
  if (!payload || typeof payload !== "object") return json({ error: "Requête invalide." }, 400);
  const { mode, question = "", article = "", messages = [] } = payload as Record<string, any>;
  if (!Object.hasOwn(MODES, mode)) return json({ error: "Mode invalide." }, 400);
  if (!env("NVIDIA_API_KEY") || !env("MODEL")) return json({ error: "Configuration NVIDIA incomplète." }, 500);
  let image = false;
  const fil = mode !== "discuter"
    ? [{ role: "user", content: String(mode === "trouver" ? question : article).slice(0, 6000) }]
    : (Array.isArray(messages) ? messages : []).slice(-8).map((m: any, i: number, l: any[]) => {
        const content = String(m.texte ?? "").slice(0, 4000);
        const role = m.role === "assistant" ? "assistant" : "user";
        if (i === l.length - 1 && String(m.photo ?? "").startsWith("data:image/jpeg;base64,") && m.photo.length < 180000) {
          image = true;
          return { role, content: [{ type: "text", text: content }, { type: "image_url", image_url: { url: m.photo } }] };
        }
        return { role, content };
      });
  const model = env(image ? "VISION_MODEL" : "MODEL") || env("MODEL");
  const r = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + env("NVIDIA_API_KEY"), "Content-Type": "application/json" },
    body: JSON.stringify({ model, temperature: 0.2, max_tokens: 700,
      messages: [{ role: "system", content: BASE + " " + MODES[mode] }, ...fil] })
  });
  if (!r.ok) {
    const detail = await r.text();
    console.error("NVIDIA API error", r.status, detail.slice(0, 1000));
    return json({ error: "Le service NVIDIA a refusé la requête.", status: r.status }, 502);
  }
  const d = await r.json();
  const reponse = d?.choices?.[0]?.message?.content;
  if (typeof reponse !== "string" || !reponse.trim()) return json({ error: "NVIDIA n'a renvoyé aucune réponse." }, 502);
  return json({ reponse });
});
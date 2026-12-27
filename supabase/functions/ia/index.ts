const env = (k: string) => Deno.env.get(k) ?? "";
const BASE = "Tu es un assistant dédié uniquement au Code civil français. Refuse poliment tout autre sujet. Ne donne pas de conseil juridique personnalisé. Ne cite le texte d'un article que s'il t'est fourni, jamais de mémoire.";
const MODES: Record<string, string> = {
  trouver: "Réponds uniquement par les numéros des articles les plus pertinents (6 maximum), séparés par des virgules.",
  expliquer: "Explique l'article fourni en français simple, 5 phrases maximum, avec un exemple, sans ajouter de règle.",
  discuter: "Réponds clairement et brièvement, en indiquant les numéros d'articles sous la forme « article 1240 »."
};
Deno.serve(async (req) => {
  const h = { "Access-Control-Allow-Origin": env("ORIGIN"), "Access-Control-Allow-Headers": "authorization, apikey, content-type" };
  const non = (s: number) => new Response("Erreur", { status: s, headers: h });
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  if (req.method !== "POST" || req.headers.get("Origin") !== env("ORIGIN")) return non(403);
  const { mode, question = "", article = "", messages = [] } = await req.json().catch(() => ({}));
  if (!Object.hasOwn(MODES, mode)) return non(400);
  let image = false;
  const fil = mode !== "discuter"
    ? [{ role: "user", content: String(mode === "trouver" ? question : article).slice(0, 6000) }]
    : (messages as any[]).slice(-8).map((m, i, l) => {
        const content = String(m.texte ?? "").slice(0, 4000);
        const role = m.role === "assistant" ? "assistant" : "user";
        if (i === l.length - 1 && String(m.photo ?? "").startsWith("data:image/jpeg;base64,") && m.photo.length < 180000) {
          image = true;
          return { role, content: [{ type: "text", text: content }, { type: "image_url", image_url: { url: m.photo } }] };
        }
        return { role, content };
      });
  const r = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + env("NVIDIA_API_KEY"), "Content-Type": "application/json" },
    body: JSON.stringify({ model: env(image ? "VISION_MODEL" : "MODEL"), temperature: 0.2, max_tokens: 700,
      messages: [{ role: "system", content: BASE + " " + MODES[mode] }, ...fil] })
  });
  if (!r.ok) return non(502);
  const d = await r.json();
  return Response.json({ reponse: d.choices[0].message.content }, { headers: h });
});

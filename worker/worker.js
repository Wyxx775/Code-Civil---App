const BASE = "Tu es un assistant dédié uniquement au Code civil français. Refuse poliment tout autre sujet. Ne donne pas de conseil juridique personnalisé. Ne cite jamais le texte d'un article de mémoire.";
const MODES = {
  trouver: "Réponds uniquement par les numéros des articles du Code civil les plus pertinents (6 maximum), séparés par des virgules.",
  expliquer: "Explique l'article fourni en français simple, en 5 phrases maximum, avec un exemple. N'ajoute aucune règle absente du texte."
};
export default {
  async fetch(req, env) {
    const h = { "Access-Control-Allow-Origin": env.ORIGIN, "Access-Control-Allow-Headers": "Content-Type" };
    if (req.method === "OPTIONS") return new Response(null, { headers: h });
    if (req.method !== "POST" || req.headers.get("Origin") !== env.ORIGIN) return new Response("Interdit", { status: 403, headers: h });
    const { mode, question = "", article = "" } = await req.json().catch(() => ({}));
    if (!Object.hasOwn(MODES, mode)) return new Response("Requête invalide", { status: 400, headers: h });
    const r = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.NVIDIA_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model: env.MODEL, temperature: 0.2, max_tokens: 500, messages: [
        { role: "system", content: BASE + " " + MODES[mode] },
        { role: "user", content: String(mode === "trouver" ? question : article).slice(0, mode === "trouver" ? 500 : 6000) }
      ] })
    });
    if (!r.ok) return new Response("Erreur NVIDIA", { status: 502, headers: h });
    const d = await r.json();
    return Response.json({ reponse: d.choices[0].message.content }, { headers: h });
  }
};

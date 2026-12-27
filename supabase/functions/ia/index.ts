const env = (k: string) => Deno.env.get(k) ?? "";

const BASE =
  "Tu es un assistant dédié uniquement au Code civil français. Refuse poliment tout autre sujet. Ne donne pas de conseil juridique personnalisé. Ne cite le texte d'un article que s'il t'est fourni, jamais de mémoire.";

const MODES: Record<string, string> = {
  trouver: "Réponds uniquement par les numéros des articles les plus pertinents (6 maximum), séparés par des virgules.",
  expliquer: "Explique l'article fourni en français simple, 5 phrases maximum, avec un exemple, sans ajouter de règle.",
  discuter: "Réponds clairement et brièvement, en indiquant les numéros d'articles sous la forme « article 1240 »."
};

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const allowedOrigin = env("ORIGIN");
  const headers = {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Vary": "Origin"
  };
  const erreur = (status: number, message: string) =>
    Response.json({ error: message }, { status, headers });

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (origin !== allowedOrigin) return erreur(403, "Origine non autorisée.");
  if (req.method !== "POST") return erreur(405, "Méthode non autorisée.");
  if (!env("NVIDIA_API_KEY")) return erreur(500, "Clé NVIDIA manquante.");

  let body: any;
  try { body = await req.json(); }
  catch { return erreur(400, "Requête JSON invalide."); }

  const { mode, question = "", article = "", messages = [] } = body;
  if (typeof mode !== "string" || !Object.hasOwn(MODES, mode)) {
    return erreur(400, "Mode IA invalide.");
  }

  let image = false;
  const fil = mode !== "discuter"
    ? [{ role: "user", content: String(mode === "trouver" ? question : article).slice(0, 6000) }]
    : (Array.isArray(messages) ? messages : []).slice(-8).map((m: any, i: number, l: any[]) => {
        const content = String(m.texte ?? "").slice(0, 4000);
        const role = m.role === "assistant" ? "assistant" : "user";
        if (i === l.length - 1 && typeof m.photo === "string" &&
            m.photo.startsWith("data:image/jpeg;base64,") && m.photo.length < 180000) {
          image = true;
          return { role, content: [
            { type: "text", text: content },
            { type: "image_url", image_url: { url: m.photo } }
          ] };
        }
        return { role, content };
      });

  const model = image ? env("VISION_MODEL") : env("MODEL");
  if (!model) return erreur(500, image ? "Modèle vision non configuré." : "Modèle NVIDIA non configuré.");

  try {
    const r = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env("NVIDIA_API_KEY"),
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 1200,
        stream: false,
        chat_template_kwargs: { enable_thinking: false },
        messages: [{ role: "system", content: BASE + " " + MODES[mode] }, ...fil]
      })
    });

    const raw = await r.text();
    if (!r.ok) {
      console.error("Erreur NVIDIA :", r.status, raw.slice(0, 3000));
      return erreur(502, "NVIDIA a refusé la requête (HTTP " + r.status + "). Vérifie les logs Supabase.");
    }

    let data: any;
    try { data = JSON.parse(raw); }
    catch {
      console.error("Réponse NVIDIA non JSON :", raw.slice(0, 3000));
      return erreur(502, "NVIDIA a renvoyé une réponse illisible.");
    }

    const message = data?.choices?.[0]?.message;
    let reponse = message?.content;
    if (Array.isArray(reponse)) {
      reponse = reponse.map((part: any) => typeof part === "string" ? part : part?.text ?? "").join("");
    }
    if (typeof reponse !== "string" || !reponse.trim()) {
      console.error("Réponse NVIDIA sans texte final :", JSON.stringify(data).slice(0, 5000));
      const reasoning = message?.reasoning_content;
      return erreur(502, reasoning
        ? "NVIDIA a renvoyé uniquement un raisonnement, sans réponse finale."
        : "NVIDIA n'a renvoyé aucun texte. Consulte les logs Supabase.");
    }

    return Response.json({ reponse }, { headers });
  } catch (e) {
    console.error("Erreur Edge Function :", e);
    return erreur(500, "Erreur interne du service IA.");
  }
});

const PROJECT = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ORIGIN = Deno.env.get("ORIGIN")!;
const headers = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
  "Vary": "Origin"
};
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers });
async function row() {
  const r = await fetch(PROJECT + "/rest/v1/app_maintenance?id=eq.1&select=*", {
    headers: { apikey: SERVICE, Authorization: "Bearer " + SERVICE }
  });
  if (!r.ok) throw new Error("Lecture de la configuration impossible.");
  const rows = await r.json();
  return rows[0];
}
async function update(values: Record<string, unknown>) {
  const r = await fetch(PROJECT + "/rest/v1/app_maintenance?id=eq.1", {
    method: "PATCH",
    headers: { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ ...values, updated_at: new Date().toISOString() })
  });
  if (!r.ok) throw new Error("Enregistrement de la configuration impossible.");
}
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
async function hash(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 210000, hash: "SHA-256" }, key, 256));
}
Deno.serve(async req => {
  if (req.headers.get("Origin") !== ORIGIN) return reply({ error: "Origine non autorisée." }, 403);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  try {
    const current = await row();
    if (req.method === "GET") return reply({ enabled: !!current.enabled, configured: !!current.setup_complete });
    if (req.method !== "POST") return reply({ error: "Méthode non autorisée." }, 405);
    const body = await req.json();
    const action = String(body.action || "");
    // La vérification du mot de passe seul reste possible pour sortir de l'écran de maintenance.
    // Les opérations qui modifient la configuration exigent une session Supabase.
    if (action !== "verify") {
      const bearer = req.headers.get("Authorization") || "";
      const publicKey = req.headers.get("apikey") || "";
      if (!/^Bearer\s+\S+/i.test(bearer) || !publicKey) return reply({ error: "Connexion requise pour administrer la maintenance." }, 401);
      const authCheck = await fetch(PROJECT + "/auth/v1/user", { headers: { apikey: publicKey, Authorization: bearer } });
      if (!authCheck.ok) return reply({ error: "Session invalide. Reconnecte-toi." }, 401);
    }
    if (action === "setup") {
      if (current.setup_complete) return reply({ error: "Le mot de passe est déjà configuré." }, 409);
      const password = String(body.newPassword || "");
      if (!password) return reply({ error: "Saisis un mot de passe." }, 400);
      const salt = crypto.randomUUID();
      await update({ password_salt: salt, password_hash: await hash(password, salt), setup_complete: true });
      return reply({ ok: true });
    }
    const password = String(body.password || "");
    if (!current.setup_complete || !current.password_salt || !current.password_hash ||
        await hash(password, current.password_salt) !== current.password_hash) {
      return reply({ error: "Mot de passe incorrect." }, 403);
    }
    if (action === "verify") return reply({ ok: true });
    if (action === "toggle") {
      await update({ enabled: !!body.enabled });
      return reply({ ok: true, enabled: !!body.enabled });
    }
    if (action === "change_password") {
      const next = String(body.newPassword || "");
      if (!next) return reply({ error: "Saisis un nouveau mot de passe." }, 400);
      const salt = crypto.randomUUID();
      await update({ password_salt: salt, password_hash: await hash(next, salt) });
      return reply({ ok: true });
    }
    return reply({ error: "Action inconnue." }, 400);
  } catch (e) {
    console.error(e);
    return reply({ error: "Service de maintenance indisponible." }, 500);
  }
});

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405, headers: corsHeaders() });
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.owner || !body.repo || !body.workflow || !body.inputs) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid payload" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders() }
      });
    }

    const { owner, repo, workflow, ref = "main", inputs } = body;
    const ghRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflow}/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "User-Agent": "myvideobox-dispatcher"
        },
        body: JSON.stringify({ ref, inputs })
      }
    );

    const text = await ghRes.text();
    return new Response(
      JSON.stringify({ ok: ghRes.ok, status: ghRes.status, details: text || undefined }),
      {
        status: ghRes.ok ? 200 : ghRes.status,
        headers: { "Content-Type": "application/json", ...corsHeaders() }
      }
    );
  }
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "https://sevcet.github.io",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}

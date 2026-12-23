const FIREBASE_API_KEY = "AIzaSyD_8Chv32EEbEB379TBWCyL-xK5LBX7fHk";
const PROJECT_ID = "pvavccseller-blog";
const BASE_URL = "https://pvavccseller.pvavccseller.workers.dev";

function slugify(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "post";
}

function xmlEscape(value) {
  return String(value).replace(/[<>&'"]/g, c => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    '"': "&quot;"
  })[c]);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/sitemap.xml") {
      try {
        const response = await fetch(
          `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery?key=${FIREBASE_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              structuredQuery: {
                from: [{ collectionId: "posts" }],
                where: {
                  fieldFilter: {
                    field: { fieldPath: "status" },
                    op: "EQUAL",
                    value: { stringValue: "published" }
                  }
                }
              }
            })
          }
        );

        if (!response.ok) {
          return new Response("Could not retrieve published posts.", {
            status: 502
          });
        }

        const results = await response.json();
        const urls = new Set([`${BASE_URL}/Blog/`]);

        for (const item of results) {
          const fields = item.document?.fields;
          if (!fields) continue;

          const title = fields.title?.stringValue || "";
          const slug = fields.slug?.stringValue || slugify(title);

          if (slug) {
            urls.add(`${BASE_URL}/Blog/${encodeURIComponent(slug)}`);
          }
        }

        const entries = [...urls].map(link =>
          `<url><loc>${xmlEscape(link)}</loc></url>`
        ).join("");

        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>` +
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`,
          {
            headers: {
              "Content-Type": "application/xml; charset=UTF-8",
              "Cache-Control": "public, max-age=300"
            }
          }
        );
      } catch (error) {
        return new Response("Sitemap generation failed.", {
          status: 500
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};

PvaVccSeller v20 URL routing update

Homepage: /Blog/
Post URLs: /Blog/post-title

This update changes the browser routing and generates SEO-friendly slugs for new posts. Existing Firestore posts continue to be identified by their document IDs internally; existing posts get a URL slug from their title unless a slug is already stored.

Cloudflare Pages supports the included _redirects fallback. If this project is deployed as a Workers Static Assets project instead of Pages, configure its assets not_found_handling as single-page-application in the Wrangler configuration for deep links to return index.html.
github build test

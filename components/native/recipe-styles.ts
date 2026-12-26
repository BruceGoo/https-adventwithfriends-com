// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#12332a;--surface:#1c4536;--surface-alt:#245647;--text:#f2ecd9;--secondary:#b7ccba;--accent:#e5b45b;--on-accent:#241a05;--line:#5b8a76;--line-hover:#74a68f;--radius-card:14px;--radius-control:8px}body{background:var(--background);color:var(--text);font-family:Figtree,'Segoe UI',sans-serif;line-height:1.65}h1,h2,h3{font-family:Gloock,Georgia,serif;font-weight:500;letter-spacing:-0.01em;text-wrap:balance}:focus-visible{outline:2px solid var(--accent);outline-offset:2px}@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}";

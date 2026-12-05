export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Training Journal · Page recovery</title>
    <meta name="description" content="Recover from a page-loading error in Training Journal." />
    <meta property="og:title" content="Training Journal · Page recovery" />
    <meta property="og:description" content="Recover from a page-loading error in Training Journal." />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root { color-scheme: light; --page: #f5f5ed; --paper: #fdfdf8; --ink: #1b322a; --forest: #183d32; --muted: #4c6258; --focus: #276950; --input-edge: oklch(0.52 0.025 160); }
      @media (prefers-color-scheme: dark) { :root { color-scheme: dark; --page: oklch(0.22 0.015 160); --paper: oklch(0.26 0.016 160); --ink: oklch(0.95 0.009 120); --forest: oklch(0.85 0.075 155); --muted: oklch(0.8 0.015 155); --focus: oklch(0.84 0.09 155); --input-edge: oklch(0.7 0.025 155); } }
      * { box-sizing: border-box; }
      body { font: 16px/1.5 system-ui, sans-serif; background: var(--page); color: var(--ink); min-height: 100dvh; margin: 0; display: flex; flex-direction: column; }
      header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; padding: 20px; }
      .brand { font-weight: 750; text-decoration: none; }
      main { flex: 1; display: grid; place-items: center; padding: 48px 20px; }
      .recovery { max-width: 28rem; width: 100%; text-align: center; }
      h1 { font-size: 1.5rem; margin: 0 0 0.5rem; letter-spacing: 0; overflow-wrap: anywhere; }
      p { color: var(--muted); margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a { color: inherit; display: inline-flex; align-items: center; min-height: 24px; overflow-wrap: anywhere; }
      .actions a, button, nav a { min-height: 44px; padding: 8px 14px; border-radius: 8px; font: inherit; cursor: pointer; }
      .actions a, button { border: 1px solid var(--input-edge); text-decoration: none; }
      .primary { background: var(--forest); color: var(--page); border-color: var(--forest); }
      .secondary { background: var(--paper); color: var(--ink); }
      :focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
      .skip { position: absolute; top: 8px; left: 8px; padding: 12px; background: var(--paper); transform: translateY(-200%); }
      .skip:focus { transform: none; }
      footer { display: flex; flex-wrap: wrap; gap: 12px 24px; padding: 24px 20px; border-top: 1px solid var(--input-edge); }
      footer span { overflow-wrap: anywhere; }
    </style>
  </head>
  <body>
    <a class="skip" href="#main" onclick="event.preventDefault();var main=document.getElementById('main');main.focus();main.scrollIntoView();">Skip to main content</a>
    <header><a class="brand" href="/">Training Journal</a><nav aria-label="Site navigation"><a href="/log">Open my log</a></nav></header>
    <main id="main" tabindex="-1"><div class="recovery">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div></main>
    <footer>
      <span>© 2026 TODO(owner): legal business name</span>
      <span>TODO(owner): contact email (example only: example@gmail.com; not a working contact address)</span>
      <a href="/contact">Contact</a>
      <a href="/privacy">Privacy Policy</a>
      <a href="/health-data-privacy">Consumer Health Data Privacy Policy</a>
      <a href="/terms">Terms of Service</a>
      <a href="/refunds">Refund Policy</a>
      <a href="/cookies">Cookie Policy</a>
      <a href="/accessibility">Accessibility Statement</a>
    </footer>
  </body>
</html>`;
}

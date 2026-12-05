import { createFileRoute, Link } from "@tanstack/react-router";
import { PolicyPage } from "../components/policy-page";
import { JOURNAL_KEY, ACCEPTANCE_KEY } from "../lib/journal-data";

export const Route = createFileRoute("/cookies")({
  head: () => ({ meta: [
    { title: "Training Journal · Cookie Policy" },
    { name: "description", content: "Necessary hosting cookies, local journal storage and anonymous visitor statistics." },
    { property: "og:title", content: "Training Journal · Cookie Policy" },
    { property: "og:description", content: "What this journal stores in your browser and why." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Cookies,
});

function Cookies() {
  return <PolicyPage title="Cookie Policy">
    <section><h2>Necessary storage only</h2><p>The cookies and browser-storage keys used by this application are strictly necessary for hosting, your requested journal and your notice acceptance. There are no advertising cookies or optional storage keys, so this site does not display a cookie consent banner.</p><p>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p></section>
    <section><h2>Journal storage</h2><dl className="storage-list"><dt>{JOURNAL_KEY}</dt><dd>Strictly necessary localStorage: your training journal and its format version.</dd><dt>{ACCEPTANCE_KEY}</dt><dd>Strictly necessary localStorage: notice acceptance date and Terms version.</dd></dl><p>These keys have no automatic expiry and are not sent to us. Both are removed by Delete all my data on this device in <Link to="/your-data">Your data</Link>. Your browser may also clear them. No separate settings or session-storage keys are used.</p></section>
    <section><h2>Analytics without device storage</h2><p>Lovable's analytics uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify visitors. Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">Lovable's privacy policy</a> explains how it handles it.</p><p>It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, and errors. Detailed data is kept for 90 days and daily summaries for a year. Click tracking is off and the application sends no custom analytics events.</p><p>We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you. Global Privacy Control prevents optional interaction tracking; it does not prevent necessary journal storage or basic statistics.</p></section>
    <section><h2>Contact</h2><p>TODO(owner): legal business name. TODO(owner): contact email. See the <Link to="/privacy">Privacy Policy</Link> for more information.</p></section>
  </PolicyPage>;
}
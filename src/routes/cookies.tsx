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
  // Draft written with AI help. Have a qualified lawyer review before launch.
  return <PolicyPage title="Cookie Policy" draft contents={[
    { id: "necessary-storage", label: "Why there is no cookie banner" },
    { id: "storage-table", label: "Cookies and browser storage" },
    { id: "cookie-analytics", label: "Visitor statistics and Global Privacy Control" },
    { id: "clear-data", label: "How to clear site data" },
    { id: "cookie-contact", label: "Contact" },
  ]}>
    <section id="necessary-storage" tabIndex={-1}><h2>Why there is no cookie banner</h2><p>Only strictly necessary cookies and storage are used: a hosting cookie, the journal you choose to use and your required notice acceptance. There are no optional advertising or tracking cookies or storage keys, so no cookie consent banner or Cookie settings control is shown.</p><p>The journal uses localStorage to keep your requested log in your browser on your device. It does not send those records to us. This storage is strictly necessary for saving your journal. It begins only after you confirm your age and accept the notice.</p></section>
    <section id="storage-table" tabIndex={-1}><h2>Cookies and browser storage</h2><div className="policy-table-wrap" role="region" aria-label="Cookies and storage table" tabIndex={0}><table className="policy-table"><caption>Storage used by this public site</caption><thead><tr><th scope="col">Name</th><th scope="col">Set by</th><th scope="col">Purpose</th><th scope="col">Lifetime</th><th scope="col">Category</th></tr></thead><tbody>
      <tr><th scope="row">Hosting version cookie</th><td>Lovable hosting</td><td>Keeps pages on the same version of the site</td><td>Within 7 days</td><td>Strictly necessary cookie</td></tr>
      <tr><th scope="row">{JOURNAL_KEY}</th><td>This journal</td><td>Session plans, recorded sets and notes</td><td>No automatic expiry; until you or your browser delete it</td><td>Strictly necessary localStorage</td></tr>
      <tr><th scope="row">{ACCEPTANCE_KEY}</th><td>This journal</td><td>Notice acceptance date and Terms version</td><td>No automatic expiry; a new Terms version requires confirmation</td><td>Strictly necessary localStorage</td></tr>
    </tbody></table></div><p>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p><p>No application cookies, session-storage keys, sign-in cookies or optional settings keys are used. The two localStorage keys are removed by Delete all my data on this device; that action does not remove the hosting cookie or downloaded backup files.</p></section>
    <section id="cookie-analytics" tabIndex={-1}><h2>Visitor statistics and Global Privacy Control</h2><p>Lovable's analytics uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify visitors. Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">Lovable's privacy policy (opens in a new tab)</a> explains how it handles it.</p><p>It records pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, and errors. Detailed data is kept for 90 days and daily summaries for a year. Click tracking is off and the application sends no custom analytics events.</p><p>We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.</p><p>Global Privacy Control is a browser signal asking sites to opt you out of certain non-essential uses of data. We honor it for optional interaction tracking, even after acceptance. There are no ad tags or custom events, and click tracking is already off. The signal does not delete your journal, block necessary storage or stop basic anonymous visit statistics.</p></section>
    <section id="clear-data" tabIndex={-1}><h2>How to clear site data</h2><p>Export a backup on <Link to="/your-data">Your data</Link> first. Clearing site data deletes your journal and acceptance from that browser; we cannot recover them. Browser menu wording varies by version.</p><ul>
      <li><strong>Chrome:</strong> Settings → Privacy and security → Third-party cookies → See all site data and permissions. Search for this site's address and delete its data.</li>
      <li><strong>Edge:</strong> Settings → Cookies and site permissions → Manage and delete cookies and site data → See all cookies and site data. Find this site and remove its data. In versions with different menus, search Settings for “site data.”</li>
      <li><strong>Firefox:</strong> Settings → Privacy &amp; Security → Cookies and Site Data → Manage Data. Find this site, choose Remove Selected, then Save Changes.</li>
      <li><strong>Safari on Mac:</strong> Safari → Settings → Privacy → Manage Website Data. Select this site and choose Remove.</li>
      <li><strong>Safari on iPhone or iPad:</strong> Settings → Apps → Safari → Advanced → Website Data. Find this site and delete its entry. On older systems, Safari appears directly in Settings.</li>
    </ul><p>For just the journal and its acceptance, use Delete all my data on this device on Your data. Other browsers, devices and exported backups are unaffected.</p></section>
    <section id="cookie-contact" tabIndex={-1}><h2>Contact</h2><p>TODO(owner): legal business name.</p><p>TODO(owner): contact email.</p><p>See the <Link to="/privacy">Privacy Policy</Link> and <Link to="/health-data-privacy">Consumer Health Data Privacy Policy</Link>.</p></section>
  </PolicyPage>;
}
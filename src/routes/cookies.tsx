import { ContactEmail } from "../components/contact-email";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PolicyPage } from "../components/policy-page";
import { JOURNAL_KEY, ACCEPTANCE_KEY } from "../lib/journal-data";
import { CUSTOM_EXERCISES_KEY, RECORDER_EXERCISES_KEY } from "../lib/exercise-catalog";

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
    <section id="necessary-storage" tabIndex={-1}><h2>Why there is no cookie banner</h2><p>The current application uses necessary storage for the journal you choose to use, your required notice acceptance and navigation scroll positions. Lovable also documents a necessary hosting cookie on published sites. No optional advertising or tracking cookies or storage keys were found in the application, so no cookie consent banner or Cookie settings control is shown. Published hosting behavior still needs verification before launch.</p><p>The journal uses localStorage to keep your requested log in your browser on your device. It does not send those records to us. This storage is strictly necessary for saving your journal. It begins only after you confirm your age and accept the notice. Navigation scroll storage can begin when you browse pages, before journal acceptance; it does not contain journal entries.</p></section>
    <section id="storage-table" tabIndex={-1}><h2>Cookies and browser storage</h2><div className="policy-table-wrap" role="region" aria-label="Cookies and storage table" tabIndex={0}><table className="policy-table"><caption>Storage used by this public site</caption><thead><tr><th scope="col">Name</th><th scope="col">Set by</th><th scope="col">Purpose</th><th scope="col">Lifetime</th><th scope="col">Category</th></tr></thead><tbody>
      <tr><th scope="row">__dpl (or __Host-dpl on enterprise hosting)</th><td>Lovable hosting; documented for published sites, not yet observed on this unpublished site</td><td>Keeps pages on the same version of the site; contains a version identifier, sometimes with a signed expiry</td><td>24 hours or 7 days, depending on hosting</td><td>Strictly necessary cookie</td></tr>
      <tr><th scope="row">{JOURNAL_KEY}</th><td>This journal</td><td>Session plans, recorded sets and notes</td><td>No automatic expiry; until you or your browser delete it</td><td>Strictly necessary localStorage</td></tr>
      <tr><th scope="row">{ACCEPTANCE_KEY}</th><td>This journal</td><td>Notice acceptance date and Terms version</td><td>No automatic expiry; a new Terms version requires confirmation</td><td>Strictly necessary localStorage</td></tr>
      <tr><th scope="row">{CUSTOM_EXERCISES_KEY}</th><td>Record exercise picker</td><td>Previously saved custom exercise names</td><td>No automatic expiry; until you or your browser delete it</td><td>Requested localStorage</td></tr>
      <tr><th scope="row">{RECORDER_EXERCISES_KEY}</th><td>Record exercise picker</td><td>Exercise IDs, names, favorites, hidden choices, selected exercise and rep counting profiles</td><td>No automatic expiry; until you or your browser delete it</td><td>Requested localStorage, saved only after journal notice acceptance</td></tr>
      <tr><th scope="row">tsr-scroll-restoration-v1_3</th><td>Site navigation</td><td>Page-navigation identifiers and horizontal/vertical scroll positions, so returning to a page restores your place; no workout fields or notes</td><td>The browser tab session; browsers may restore it when reopening a session</td><td>Strictly necessary sessionStorage</td></tr>
    </tbody></table></div><p>Lovable documents the hosting cookie above as containing no visitor information. The exact cookie variant and expiry on this site must be checked after publication; none was observed in local testing.</p><p>No application or sign-in cookies are used. Exercise choices are stored only for the picker you choose to use, not tracking. Delete all my data on this device removes the journal, acceptance and both exercise localStorage keys, not navigation sessionStorage, the hosting cookie or downloaded backup files. Closing the tab ends navigation storage's normal lifetime; browser session recovery may restore it. To remove other site storage, use your browser's site-data controls.</p></section>
    <section id="cookie-analytics" tabIndex={-1}><h2>Visitor statistics and Global Privacy Control</h2><p>Visitor analytics is enabled in the site's settings and click tracking is off. The application sends no custom analytics events. Lovable documents its published-site analytics as using no cookies or device storage, not retaining IP addresses and not identifying visitors. This describes the provider's documented behavior, not an independent inspection of this site's published traffic. <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">Lovable's privacy policy (opens in a new tab)</a> explains how it handles information.</p><p>The documented statistics include pages visited, where visitors came from, country, browser, operating system and device type, time on page, page speed and errors. Detailed data is kept for 90 days and daily summaries for a year. The editor preview is not counted as published-site analytics.</p><p>Global Privacy Control is a browser signal asking sites to opt you out of certain non-essential uses of data. The application has no sale, advertising-sharing or optional tracking flow. Lovable documents that it drops interaction tracking and custom events when this signal is enabled, even after acceptance, while basic page visits, time, speed and errors continue without cookies or identifying visitors. The signal does not delete your journal or block necessary storage. Actual published requests, collection domains and signal handling must still be verified before launch.</p></section>
    <section id="clear-data" tabIndex={-1}><h2>How to clear site data</h2><p>Export a backup on <Link to="/your-data">Your data</Link> first. Clearing site data deletes your journal and acceptance from that browser; we cannot recover them. Browser menu wording varies by version.</p><ul>
      <li><strong>Chrome:</strong> Settings → Privacy and security → Third-party cookies → See all site data and permissions. Search for this site's address and delete its data.</li>
      <li><strong>Edge:</strong> Settings → Cookies and site permissions → Manage and delete cookies and site data → See all cookies and site data. Find this site and remove its data. In versions with different menus, search Settings for “site data.”</li>
      <li><strong>Firefox:</strong> Settings → Privacy &amp; Security → Cookies and Site Data → Manage Data. Find this site, choose Remove Selected, then Save Changes.</li>
      <li><strong>Safari on Mac:</strong> Safari → Settings → Privacy → Manage Website Data. Select this site and choose Remove.</li>
      <li><strong>Safari on iPhone or iPad:</strong> Settings → Apps → Safari → Advanced → Website Data. Find this site and delete its entry. On older systems, Safari appears directly in Settings.</li>
    </ul><p>For just the journal and its acceptance, use Delete all my data on this device on Your data. Other browsers, devices and exported backups are unaffected.</p></section>
    <section id="cookie-contact" tabIndex={-1}><h2>Contact</h2><p>TODO(owner): legal business name.</p><p><ContactEmail />.</p><p>See the <Link to="/privacy">Privacy Policy</Link> and <Link to="/health-data-privacy">Consumer Health Data Privacy Policy</Link>.</p></section>
  </PolicyPage>;
}
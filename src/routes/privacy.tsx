import { createFileRoute, Link } from "@tanstack/react-router";
import { PolicyPage } from "../components/policy-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [
    { title: "Training Journal · Privacy Policy" },
    { name: "description", content: "How local training records, backups, hosting and anonymous visitor statistics are handled." },
    { property: "og:title", content: "Training Journal · Privacy Policy" },
    { property: "og:description", content: "Browser-only training data and the visitor information used to operate this site." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Privacy,
});

function Privacy() {
  return <PolicyPage title="Privacy Policy">
    <section><h2>Who operates this service</h2><p>TODO(owner): legal business name operates this service, which is intended for users age 18 or older in the United States. Contact: TODO(owner): contact email. Mailing address: TODO(owner): mailing address.</p></section>
    <section><h2>Your training records</h2><p>Your journal stores its format version and sessions in localStorage in your own browser: session identifiers, weeks, titles, scheduled dates, planned movements and targets, workout status, recorded movements, weights, repetitions, completed-set marks and movement notes. It also stores your notice acceptance date and Terms version.</p><p>Training records can contain sensitive health information. They are not uploaded, sent to analytics, sold or shared by this application. There are no accounts or online backups. TODO(owner): legal business name cannot see or restore them. Anyone with access to this browser may be able to read them. This is not encrypted storage.</p><p>Records have no automatic expiry. Clearing browser storage removes them. The <Link to="/your-data">Your data</Link> page lets you export a JSON backup, validate and import a backup after confirmation, or delete the journal and acceptance from this browser. Exported files remain wherever you save them; you are responsible for protecting and deleting those copies. Import does not transfer another person's agreement to the Terms.</p></section>
    <section><h2>Visitor statistics</h2><p>Lovable's analytics uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify visitors. Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">Lovable's privacy policy</a> explains how it handles it.</p><p>It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, and errors. Detailed data is kept for 90 days and daily summaries for a year. Click tracking is off and this application sends no custom analytics events.</p><p>We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you. Global Privacy Control is honored for optional interactions; it does not stop these basic statistics.</p></section>
    <section><h2>Hosting and connections</h2><p>Lovable hosts the site and serves the application's files and images. Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p><p>The site uses fonts already on your device. It has no ad pixels, session recorders, video, map or social embeds. Opening an external policy link takes you to that provider's site, where its policy applies. See our <Link to="/cookies">Cookie Policy</Link>.</p></section>
    <section><h2>Contact and privacy requests</h2><p>The Contact page has no submission form. If you send an email, we will use your email and message to reply to you. Do not include training records or other sensitive health information. Contact TODO(owner): contact email for privacy questions. Local training records can be accessed, corrected, exported and deleted directly in your browser; we cannot do this on your behalf.</p><p>TODO(owner): email provider and retention period. TODO(owner): legal review of Washington consumer health data and California privacy requirements, applied uniformly to users.</p></section>
  </PolicyPage>;
}
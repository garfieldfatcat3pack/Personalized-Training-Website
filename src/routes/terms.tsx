import { createFileRoute, Link } from "@tanstack/react-router";
import { PolicyPage } from "../components/policy-page";
import { TERMS_VERSION } from "../lib/journal-data";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [
    { title: "Training Journal · Terms of Service" },
    { name: "description", content: "Terms for adult United States users of the browser-only training journal." },
    { property: "og:title", content: "Training Journal · Terms of Service" },
    { property: "og:description", content: "Age requirements, local records and limitations of the training journal." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Terms,
});

function Terms() {
  return <PolicyPage title="Terms of Service">
    <section><h2>Operator and eligibility</h2><p>TODO(owner): legal business name provides this service for users in the United States who are 18 or older. By selecting both confirmations and choosing Start my log, you agree to these Terms and confirm that you have read the <Link to="/privacy">Privacy Policy</Link>. Your acceptance date and Terms version ({TERMS_VERSION}) are saved in this browser. A new Terms version requires a new confirmation, without replacing your existing training records.</p></section>
    <section><h2>The journal</h2><p>The journal lets you browse the existing 24-week sample program, move planned sessions, preview movement swaps, record sets and notes, and review completed workouts. The sample workouts are fictional examples, not a personalized prescription, coaching service or promise of results. The journal is a record-keeping tool, not medical advice or a diagnostic or safety tool.</p></section>
    <section><h2>Local records and backups</h2><p>Your records are saved only in this browser on this device. TODO(owner): legal business name cannot access, back up or restore them. Anyone who uses the browser can see them. Clearing browser data deletes them. Export backups regularly using <Link to="/your-data">Your data</Link> and keep the files private. Imports replace existing journal records only after you confirm. Deletion affects this browser, not other devices or exported files. Records have no automatic expiry.</p></section>
    <section><h2>Payments and governing law</h2><p>There is no payment or subscription checkout in the current application. TODO(owner): payment model. TODO(owner): refund terms. TODO(owner): state and country you operate from.</p><p>TODO(owner): legal review of these Terms, including applicable California automatic-renewal requirements before introducing subscriptions. These Terms do not waive rights that applicable law gives you.</p></section>
    <section><h2>Contact</h2><p>TODO(owner): legal business name. Email: TODO(owner): contact email. Mailing address: TODO(owner): mailing address. See <Link to="/contact">Contact</Link>.</p></section>
  </PolicyPage>;
}
import { ContactEmail } from "../components/contact-email";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PolicyPage } from "../components/policy-page";

export const Route = createFileRoute("/health-data-privacy")({
  head: () => ({ meta: [
    { title: "Training Journal · Consumer Health Data Privacy Policy" },
    { name: "description", content: "On-device handling of training and health notes under Washington and similar state privacy laws." },
    { property: "og:title", content: "Training Journal · Consumer Health Data Privacy Policy" },
    { property: "og:description", content: "Your training and health notes stay in your browser; how to manage them and contact the operator." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: HealthDataPrivacy,
});

function HealthDataPrivacy() {
  // Draft written with AI help. Have a qualified lawyer review before launch.
  return <PolicyPage title="Consumer Health Data Privacy Policy" draft contents={[
    { id: "health-scope", label: "Who this policy covers" },
    { id: "on-device", label: "Health information stays on your device" },
    { id: "health-received", label: "Information we receive" },
    { id: "health-controls", label: "Your control and requests" },
    { id: "future-collection", label: "If our practices change" },
    { id: "health-contact", label: "Contact us" },
  ]}>
    <section id="health-scope" tabIndex={-1}><h2>Who this policy covers</h2><p>TODO(owner): legal business name provides this separate policy for Washington's My Health My Data Act and similar US state consumer health data laws. We apply the on-device protections described here to all users. The service is intended for adults in the United States.</p></section>
    <section id="on-device" tabIndex={-1}><h2>Health information stays on your device</h2><p>Training logs, weights, repetitions and movement notes stay only in your own browser. If you type body measurements or injury information into a movement note, it also stays on your device; there is no dedicated body-measurement, injury, video or image-analysis feature.</p><p>The goal picker also stays on-device. Your goal, equipment, schedule, training rhythm and start date are stored with your workouts only after notice acceptance and an explicit save. Treat these choices and backups as sensitive. The quiz does not assess your health or collect medical history; it matches preset workouts, not medical or individualized coaching advice.</p><p>We do not collect, receive, see or store these journal entries on our servers. They are not sent to hosting logs, analytics or other providers by the application. There are no accounts, cloud sync or automatic online backups.</p><p>We do not sell or share consumer health data from the journal. The application does not use geofencing, advertising pixels or session recording.</p></section>
    <section id="health-received" tabIndex={-1}><h2>Information we receive</h2><p>The only information we receive or have processed for us is described in the <Link to="/privacy">Privacy Policy</Link>: anonymous visit statistics, technical hosting information and email you choose to send. There is no contact form. Do not send health information by email; an email is received by us and our email provider, unlike a local journal entry.</p><p>The Privacy Policy identifies providers, purposes, known retention periods and unresolved owner details. Basic visit statistics do not identify you. We do not sell or share consumer health data for advertising.</p></section>
    <section id="health-controls" tabIndex={-1}><h2>Your control and requests</h2><p>Use <Link to="/your-data">Your data</Link> to export a backup, import after validation and confirmation, or delete all journal data from this browser. Records have no automatic expiry. Clearing browser data deletes them and we cannot recover them. Downloaded backups must be managed separately.</p><p>If you believe we hold health information you sent outside the journal, contact <ContactEmail /> to request access, correction or deletion. The request and appeal process in the Privacy Policy is available to you; we respond within 45 days and do not discriminate for asking. We cannot retrieve or delete your local journal remotely.</p></section>
    <section id="future-collection" tabIndex={-1}><h2>If our practices change</h2><p>If a future feature, such as accounts or cloud sync, would collect consumer health data, we will update this policy and ask for consent before collecting anything. Those features do not exist today. This policy does not authorize future uploads or change where current journal records are stored.</p><p>TODO(owner): how users will be notified of material privacy policy changes before they take effect.</p></section>
    <section id="health-contact" tabIndex={-1}><h2>Contact us</h2><p>Operator: TODO(owner): legal business name.</p><p>Email: <ContactEmail />.</p><p>Mailing address: TODO(owner): mailing address.</p><p>See <Link to="/contact">Contact</Link> or the <Link to="/privacy">Privacy Policy</Link>.</p></section>
  </PolicyPage>;
}
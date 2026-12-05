import { ContactEmail } from "../components/contact-email";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PolicyPage } from "../components/policy-page";
import { TERMS_VERSION } from "../lib/journal-data";
import { TERMS_RULES } from "../lib/terms-rules";
import { LegalHostingNotice } from "../components/legal-hosting-notice";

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
  return <PolicyPage title="Terms of Service" draft contents={[
    { id: "acceptance", label: "Acceptance and eligibility" },
    { id: "service", label: "What the service is" },
    { id: "fitness-disclaimer", label: "Fitness and medical disclaimer" },
    { id: "training-risk", label: "Training at your own risk" },
    { id: "backups", label: "Your data and backups" },
    { id: "acceptable-use", label: "Acceptable use and intellectual property" },
    { id: "third-party-services", label: "Third-party services" },
    { id: "payments", label: "Payments, renewals and cancellations" },
    { id: "warranties", label: "Warranties" },
    { id: "liability", label: "Limits of liability" },
    { id: "indemnity", label: "Responsibility for misuse" },
    { id: "disputes", label: "Disputes and governing law" },
    { id: "changes", label: "Changes and severability" },
    { id: "terms-contact", label: "Contact" },
  ]}>
    <section id="acceptance" tabIndex={-1}><h2>Acceptance and eligibility</h2><p>TODO(owner): legal business name provides this service for users in the United States who are 18 or older. On the first-visit notice, you must check both required boxes: confirm you are 18 or older, and agree to these Terms and acknowledge reading the <Link to="/privacy">Privacy Policy</Link>. Choosing Start my log saves your acceptance date and Terms version ({TERMS_VERSION}) in this browser. It is not consent to payment or to collecting your health data.</p></section>
    <section id="service" tabIndex={-1}><h2>What the service is</h2><p>This is a tool for planning, logging and analyzing your own training by reviewing your records. Today, you can browse the existing 24-week sample program, move planned sessions, preview movement swaps, record sets and notes, and search or filter completed workouts. There are no long-term graphs, technique handbook, video uploads or automated technique-analysis screens.</p><p>The sample workouts are fictional examples, not a personalized prescription or a promise of results. This service is not coaching, medical care or physical therapy.</p></section>
    <section className="fitness-warning" id="fitness-disclaimer" tabIndex={-1}><h2>Fitness and medical disclaimer</h2><p><strong>This service does not provide medical advice.</strong> Talk to a doctor before starting or changing training, especially if you have an injury or health condition. Stop training and get help if you feel pain, dizziness, chest pain or shortness of breath. Seek urgent medical help when symptoms are severe or may be an emergency.</p><p>If automated technique analysis is added in the future, it will be an estimate that can be wrong, not a medical, diagnostic or safety tool. It must not be relied on for safety or injury decisions. No such analysis is available today.</p></section>
    <section id="training-risk" tabIndex={-1}><h2>Training at your own risk</h2><p>Physical training carries an inherent risk of injury. You choose your own program, loads, technique, equipment and environment, and decide whether and how to train. You train at your own risk. This does not remove rights or responsibilities that cannot be excluded by law.</p></section>
    <section id="backups" tabIndex={-1}><h2>Your data and backups</h2><p>Your journal is saved only in this browser on this device. TODO(owner): legal business name cannot see, back up or restore it. Anyone who uses this browser can see it. You are responsible for regularly exporting backups using <Link to="/your-data">Your data</Link> and keeping those files private.</p><p>We cannot recover records lost when browser storage is cleared, the browser stops retaining it, or a device is lost or damaged. To the extent the law allows, we are not responsible for that loss. Imports replace existing journal records only after you confirm. Deletion affects this browser, not other devices or exported files. Records have no automatic expiry.</p></section>
    <section id="acceptable-use" tabIndex={-1}><h2>Acceptable use and intellectual property</h2><p>Use the service lawfully. Do not interfere with its operation, introduce malicious code, try to access another person's data without permission, infringe others' rights, or use it to mislead or harm others.</p><p>You retain your rights to your training entries. The app, its original design and original content belong to TODO(owner): legal business name or their respective rights holders, subject to third-party licenses. You may use the app for your own training; this does not transfer ownership of it. Third-party open-source rights remain unchanged. No technique handbook exists today; if original handbook content is later added, the same ownership rules apply.</p><p>There is no video or image upload or analysis feature today. If one is added, use only footage you have the right to use, and do not include other people without their permission.</p></section>
    <section id="third-party-services" tabIndex={-1}><h2>Third-party services</h2><p>Your browser provides local storage. Lovable provides hosting and visitor statistics. Links to third-party sites are subject to those sites' own terms and privacy practices; we do not control them. No account, payment processor or training-data cloud service is connected.</p><LegalHostingNotice /></section>
    <section id="payments" tabIndex={-1}><h2>Payments, renewals and cancellations</h2><p>There is no checkout or subscription in the current app. Paid access is planned as a one-time payment; the price and other payment details are not yet set. See the <Link to="/refunds">Refund and Cancellation Policy</Link> for the payment model, refund placeholders, refund requests, and safeguards required before any future automatic renewal. Accepting these Terms does not authorize charges.</p></section>
    <section id="warranties" tabIndex={-1}><h2>Warranties</h2><p>To the extent the law allows, the service is provided “as is” and “as available,” without warranties, including implied warranties of merchantability, fitness for a particular purpose and non-infringement. We do not promise uninterrupted or error-free access, accurate automated estimates, a particular training result, or recovery of local data. Mandatory warranties and consumer protections remain in place.</p></section>
    <section id="liability" tabIndex={-1}><h2>Limits of liability</h2><p>To the extent the law allows, we are not liable for indirect or consequential damages arising from use of the service. Our total liability arising from the service is capped at the greater of what you paid us in the previous {TERMS_RULES.liabilityLookbackMonths} months or US${TERMS_RULES.liabilityFloorUsd}.</p><p>Nothing in these Terms limits liability that cannot be limited by law, including for gross negligence, fraud or wilful misconduct, or your rights as a consumer under mandatory law.</p></section>
    <section id="indemnity" tabIndex={-1}><h2>Responsibility for misuse</h2><p>To the extent the law allows, if your unlawful misuse of the service or infringement of another person's rights causes a third-party claim against us, you agree to cover reasonable losses and defense costs caused by that misuse. This does not cover our own wrongdoing or ordinary lawful use of the journal. We will promptly notify you of a claim, allow reasonable participation in its defense, and not agree to a settlement imposing obligations on you without your consent.</p></section>
    <section id="disputes" tabIndex={-1}><h2>Disputes and governing law</h2><p>First contact us at <ContactEmail /> and try to resolve a dispute informally for {TERMS_RULES.informalResolutionDays} days. This does not prevent urgent relief or steps needed to preserve mandatory rights or meet legal deadlines.</p><p>TODO(lawyer): choose between binding individual arbitration with a class-action waiver, small-claims exception and 30-day opt-out, or the courts of TODO(owner): state and country you operate from.</p><p>No arbitration or court option has been selected in this draft.</p><p>Governing law: TODO(owner): state and country you operate from. This does not remove mandatory protections consumers have where they live.</p></section>
    <section id="changes" tabIndex={-1}><h2>Changes and severability</h2><p>When these Terms materially change, we will update the effective date and Terms version. The journal notice will ask you to check both confirmations again before using the journal. Your existing training records will not be replaced or deleted by that request.</p><p>TODO(owner): how users will receive advance notice of material Terms changes.</p><p>If a provision cannot be enforced, the remaining Terms continue to apply to the extent the law allows.</p></section>
    <section id="terms-contact" tabIndex={-1}><h2>Contact</h2><p>Operator: TODO(owner): legal business name.</p><p>Email: <ContactEmail />.</p><p>Mailing address: TODO(owner): mailing address.</p><p>See <Link to="/contact">Contact</Link>.</p></section>
  </PolicyPage>;
}
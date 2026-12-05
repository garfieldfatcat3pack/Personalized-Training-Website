import { ContactEmail } from "../components/contact-email";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PolicyPage } from "../components/policy-page";
import { LegalHostingNotice } from "../components/legal-hosting-notice";
import { TERMS_RULES } from "../lib/terms-rules";

export const Route = createFileRoute("/refunds")({
  head: () => ({ meta: [
    { title: "Training Journal · Refund and Cancellation Policy" },
    { name: "description", content: "Current payment status, unresolved refund terms and safeguards required before any future subscriptions." },
    { property: "og:title", content: "Training Journal · Refund and Cancellation Policy" },
    { property: "og:description", content: "Payment, refund request and future subscription cancellation terms for the training journal." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Refunds,
});

function Refunds() {
  return <PolicyPage title="Refund and Cancellation Policy" draft contents={[
    { id: "payment-status", label: "Current payments and refund terms" },
    { id: "future-charges", label: "Before any future charge" },
    { id: "subscriptions", label: "If auto-renewing subscriptions are offered" },
    { id: "refund-requests", label: "Requesting a refund" },
    { id: "refund-providers", label: "Hosting and privacy" },
    { id: "refund-contact", label: "Contact" },
  ]}>
    <section id="payment-status" tabIndex={-1}><h2>Current payments and refund terms</h2><p>The current app has no checkout, payment collection, paid plan or subscription cancellation feature. Paid access is planned as a one-time payment, not a subscription; absence of a checkout today is not a promise that the service will always be free.</p><p>Payments: one-time payment.</p><p>Refund terms: TODO(owner): refund terms.</p><p>We do not set refund amounts, eligibility windows or exceptions in this draft. Nothing in this policy removes mandatory consumer rights.</p></section>
    <section id="future-charges" tabIndex={-1}><h2>Before any future charge</h2><p>We will give advance notice and ask for your consent before introducing a charge. Accepting the journal notice or these policies does not authorize a payment or automatic renewal.</p></section>
    <section id="subscriptions" tabIndex={-1}><h2>If auto-renewing subscriptions are offered</h2><p>Subscriptions do not exist today. Before offering them, we will apply the same subscription safeguards to all users, including applicable California automatic-renewal protections. Any future checkout and cancellation process must meet these requirements:</p><ul>
      <li>Before you enter payment details, clearly show the price, billing frequency, that the subscription renews automatically until cancelled, and how to cancel.</li>
      <li>Ask for separate agreement through an unchecked “I agree to automatic renewal” checkbox. Agreement to the Terms alone is not renewal consent.</li>
      <li>Send a confirmation containing the price, billing frequency, automatic-renewal terms and cancellation instructions in a form you can keep.</li>
      <li>Offer online cancellation that works right away, without requiring a phone call or email. Show at most one retention offer next to the cancel button, never as an obstacle to cancellation.</li>
      <li>Send a reminder before any free trial becomes paid.</li>
    </ul><p>These are requirements for a future paid service, not controls available in the current journal.</p></section>
    <section id="refund-requests" tabIndex={-1}><h2>Requesting a refund</h2><p>If you believe you have paid us and want a refund, contact <ContactEmail />. Describe the payment and your request; do not send training records, sensitive health information or full card details.</p><p>When payments are available, we will reply to refund requests within {TERMS_RULES.refundReplyBusinessDays} business days of receiving them. If we approve a refund, we will issue it to the original payment method within {TERMS_RULES.refundIssueBusinessDays} business days of approval and confirm when it has been issued.</p><p>Business days are Monday through Friday, excluding observed U.S. federal holidays; counting starts on the next business day after receipt or approval. Your bank or payment provider may take additional time to credit the refund after we issue it.</p><p>A reply is not necessarily a final decision; if we need more payment information, we will explain what is needed. The exact refund terms above and any mandatory legal rights determine the outcome. These timelines do not guarantee refund eligibility or delay any shorter deadline required by law. No payment collection or automated refund handling exists in the current app.</p></section>
    <section id="refund-providers" tabIndex={-1}><h2>Hosting and privacy</h2><LegalHostingNotice /></section>
    <section id="refund-contact" tabIndex={-1}><h2>Contact</h2><p>Operator: TODO(owner): legal business name.</p><p>Email: <ContactEmail />.</p><p>Mailing address: TODO(owner): mailing address.</p><p>See <Link to="/contact">Contact</Link> and the <Link to="/terms">Terms of Service</Link>.</p></section>
  </PolicyPage>;
}
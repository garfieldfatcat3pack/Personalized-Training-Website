import { ContactEmail } from "../components/contact-email";
import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "../components/policy-page";

export const Route = createFileRoute("/accessibility")({
  head: () => ({ meta: [
    { title: "Training Journal · Accessibility Statement" },
    { name: "description", content: "Accessibility target, review date, known limitations and how to report a problem with Training Journal." },
    { property: "og:title", content: "Training Journal · Accessibility Statement" },
    { property: "og:description", content: "Our WCAG 2.2 AA target and accessibility review for the browser-only training journal." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Accessibility,
});

function Accessibility() {
  return <PolicyPage title="Accessibility Statement" contents={[
    { id: "accessibility-target", label: "Our target" },
    { id: "accessibility-limitations", label: "Known limitations" },
    { id: "accessibility-contact", label: "Report a problem" },
  ]}>
    <p>Review date: December 5, 2026.</p>
    <section id="accessibility-target" tabIndex={-1}><h2>Our target</h2><p>Our target is the Web Content Accessibility Guidelines (WCAG) 2.2 Level AA. We review keyboard access, visible focus, labels, contrast, reduced motion and layouts at narrow widths. We do not use an accessibility overlay or widget. Automated checks and browser testing help us find problems; they are not a certification of complete conformance.</p></section>
    <section id="accessibility-limitations" tabIndex={-1}><h2>Known limitations</h2><ul>
      <li>The homepage includes a static image of the sample journal. Its alternative text describes what it shows; the actual journal is available as text and controls through “Open my log.”</li>
      <li>Date and file selection use your browser’s built-in controls. Their appearance and keyboard behavior can differ between browsers and operating systems.</li>
      <li>Testing has not covered every browser, screen reader or assistive technology combination. Manual testing with screen readers and additional browsers remains necessary.</li>
      <li>The contact email below is unfinished, so an accessibility reporting channel is not yet operational.</li>
    </ul></section>
    <section id="accessibility-contact" tabIndex={-1}><h2>Report a problem</h2><p>Contact: <ContactEmail />.</p><p>Tell us which page and action caused the problem and, if you can, which browser and assistive technology you used. Do not send training records or sensitive health information.</p></section>
  </PolicyPage>;
}

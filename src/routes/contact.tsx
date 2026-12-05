import { createFileRoute, Link } from "@tanstack/react-router";
import journalMark from "../assets/journal-mark.svg.asset.json";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Training Journal · Contact" },
      { name: "description", content: "Legal operator and contact details for Training Journal." },
      { property: "og:title", content: "Training Journal · Contact" },
      { property: "og:description", content: "Legal operator and contact details for Training Journal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Contact,
});

function Contact() {
  return (
    <div className="landing">
      <a className="skip" href="#contact-main">Skip to content</a>
      <header className="landing-header">
        <Link className="brand" to="/"><img src={journalMark.url} width={40} height={40} alt="" /><span>Training Journal</span></Link>
        <nav aria-label="Site navigation"><Link to="/">Home</Link></nav>
      </header>
      <main className="contact-main" id="contact-main" tabIndex={-1}>
        <h1>Contact</h1>
        <dl className="contact-details">
          <div><dt>Legal operator</dt><dd>TODO(owner): legal business name</dd></div>
          <div><dt>Email</dt><dd><p>TODO(owner): contact email</p><a href="mailto:TODO(owner): contact email">Email: TODO(owner): contact email</a></dd></div>
          <div><dt>Mailing address</dt><dd>TODO(owner): mailing address</dd></div>
        </dl>
      </main>
    </div>
  );
}
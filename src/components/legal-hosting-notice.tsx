import { Link } from "@tanstack/react-router";

export function LegalHostingNotice() {
  return <>
    <p>Lovable hosts this site. It documents a necessary published-site cookie named __dpl (or __Host-dpl on enterprise hosting), containing a site-version identifier, sometimes with a signed expiry, not visitor information. It lasts 24 hours or 7 days depending on hosting. This site's actual cookie variant and expiry still need verification after publication.</p>
    <p>Lovable documents its published-site analytics as using no cookies or device storage, not retaining IP addresses and not identifying visitors. <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">Lovable's privacy policy (opens in a new tab)</a> explains the provider's handling.</p>
    <p>The documented statistics include pages visited, where visitors came from, country, browser, operating system and device type, time on page, page speed and errors. Detailed data is kept for 90 days and daily summaries for a year. Visitor analytics is enabled in site settings; click tracking is off and this app sends no custom analytics events. The editor preview is not counted.</p>
    <p>These are the provider's documented practices, not an independent verification of this unpublished site's traffic. The application does not send journal entries to analytics. Read the <Link to="/privacy">Privacy Policy</Link> and <Link to="/cookies">Cookie Policy</Link> for local storage, hosting, signal-handling limitations and information you send by email.</p>
  </>;
}
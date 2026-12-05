import { Link } from "@tanstack/react-router";

export function LegalHostingNotice() {
  return <>
    <p>Lovable hosts this site. Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
    <p>Lovable's analytics uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify visitors. Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer">Lovable's privacy policy (opens in a new tab)</a> explains how it handles it.</p>
    <p>It records pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, and errors. Detailed data is kept for 90 days and daily summaries for a year. Click tracking is off and this app sends no custom analytics events.</p>
    <p>We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you. Your training entries are not sent to analytics. Read the <Link to="/privacy">Privacy Policy</Link> and <Link to="/cookies">Cookie Policy</Link> for information about local storage, hosting and information you send by email.</p>
  </>;
}
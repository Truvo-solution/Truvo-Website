import type { Metadata } from 'next';
import { AppConfig } from '@/shared/config/AppConfig';

export const metadata: Metadata = {
  title: 'Enquiry privacy policy',
  alternates: { canonical: '/privacy' },
};
export default function PrivacyPage() {
  return (
    <main id="main" className="section-pad container section-dark privacy-policy">
      <a href="/#contact">Back to contact</a>
      <h1>Enquiry privacy policy</h1>
      <p>
        When you enquire or book a call, we use the details you provide to respond, understand your
        project and arrange your meeting. Please avoid including sensitive personal information in
        your project brief.
      </p>
      <h2>Information we process</h2>
      <p>
        This can include your name, email, optional telephone number, company, website, project
        brief, service, budget, selected meeting time and time zone.
      </p>
      <h2>Service providers</h2>
      <p>
        Cal.com processes booking and enquiry details, calendar invitations and configured
        notifications. Google Calendar and Google Meet support the meeting. If an additional
        notification service is configured, it receives your enquiry and booking details to deliver
        the business notification. These providers may process data outside your country.
      </p>
      <p>
        When enabled, Cloudflare Turnstile processes browser and network signals for spam
        prevention. Our server uses a temporary keyed fingerprint of the network address for rate
        limiting in a Redis service. Raw addresses, enquiry contents, tokens and provider responses
        are not written to application monitoring logs.
      </p>
      <h2>Retention and choices</h2>
      <p>
        When error monitoring is enabled, Sentry receives technical failure codes, application
        release and environment, and compiled stack locations to help us repair the website. Reports
        exclude enquiry contents, arbitrary error messages, cookies and user identifiers. Session
        recording is disabled. Sentry receives network connections; its project is configured to
        prevent storing IP addresses. Error reports on the free plan are retained for up to 30 days.
      </p>
      <p>
        Enquiries remain in the business booking and notification systems for follow-up and
        administration. You can contact us to request access, correction or deletion, or ask about
        the applicable retention period. Provider records and backups are subject to their retention
        settings and applicable obligations. Rate-limit counters expire after ten minutes.
      </p>
      <p>
        We use your submission to handle your enquiry and meeting. It does not subscribe you to
        marketing. You can choose to email us instead of submitting the form.
      </p>
      <h2>Contact</h2>
      <p>
        For privacy requests, email <a href={`mailto:${AppConfig.email}`}>{AppConfig.email}</a>.
      </p>
      <p>
        <a href="https://cal.com/privacy">Cal.com privacy notice</a> ·{' '}
        <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy notice</a> ·{' '}
        <a href="https://policies.google.com/privacy">Google privacy notice</a> ·{' '}
        <a href="https://sentry.io/privacy/">Sentry privacy notice</a>
      </p>
    </main>
  );
}

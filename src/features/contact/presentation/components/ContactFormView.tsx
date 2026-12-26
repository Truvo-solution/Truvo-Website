'use client';
import { CheckCircle2 } from 'lucide-react';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import { contactServices } from '@/features/contact/domain/contact';
import type { useContactForm } from '@/features/contact/application/useContactForm';
export function ContactFormView({
  fields,
  status,
  errorMessage,
  update,
  submit,
}: ReturnType<typeof useContactForm>) {
  return (
    <form
      className="contact-form"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      aria-busy={status === 'sending'}
    >
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="contact-name">
            Your name <span>*</span>
          </label>
          <input
            maxLength={100}
            id="contact-name"
            disabled={status === 'sending'}
            name="name"
            autoComplete="name"
            placeholder="Name"
            value={fields.name}
            onChange={(e) => update('name', e.target.value)}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="contact-email">
            Work email <span>*</span>
          </label>
          <input
            maxLength={254}
            id="contact-email"
            disabled={status === 'sending'}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={fields.email}
            onChange={(e) => update('email', e.target.value)}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="contact-company">Company</label>
          <input
            maxLength={200}
            id="contact-company"
            disabled={status === 'sending'}
            name="company"
            autoComplete="organization"
            placeholder="Your company"
            value={fields.company}
            onChange={(e) => update('company', e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="contact-service">What do you need?</label>
          <select
            id="contact-service"
            disabled={status === 'sending'}
            name="service"
            value={fields.service}
            onChange={(e) => update('service', e.target.value)}
          >
            <option value="">Choose a service</option>
            {contactServices.map((service) => (
              <option key={service}>{service}</option>
            ))}
          </select>
        </div>
        <div className="form-field form-field--full">
          <label htmlFor="contact-message">
            A little about your project <span>*</span>
          </label>
          <textarea
            maxLength={5000}
            id="contact-message"
            disabled={status === 'sending'}
            name="message"
            rows={4}
            placeholder="What are you working towards, and where could you use a hand?"
            value={fields.message}
            onChange={(e) => update('message', e.target.value)}
            required
          />
        </div>
      </div>
      <div className="form-submit-row">
        <BookACallLink
          as="button"
          type="submit"
          variant="sendEnquiry"
          disabled={status === 'sending'}
          loading={status === 'sending'}
          loadingLabel="SENDING"
        />
        <p className="form-privacy">
          Your details are used to respond to this enquiry. Read our{' '}
          <a href="/privacy" target="_blank" rel="noopener noreferrer">
            privacy policy
          </a>{' '}
          before submitting.
        </p>
      </div>
      {status === 'sent' && (
        <p className="form-status form-status--success" role="status">
          <CheckCircle2 size={17} /> Thanks — your enquiry has been sent.
        </p>
      )}
      {status === 'preview' && (
        <p className="form-status" role="status">
          This form is in preview mode. No message was delivered. Please email us directly.
        </p>
      )}
      {status === 'error' && (
        <p className="form-status form-status--error" role="alert">
          {errorMessage}
        </p>
      )}
    </form>
  );
}

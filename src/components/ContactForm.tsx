import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { BookACallLink } from './BookACallLink';

type FormState = 'idle' | 'sending' | 'sent' | 'preview' | 'error';

type FormFields = {
  name: string;
  email: string;
  company: string;
  service: string;
  message: string;
};

const initialFields: FormFields = { name: '', email: '', company: '', service: '', message: '' };

export interface ContactFormProps {
  /** Approved service names offered in the "What do you need?" select. */
  serviceOptions: string[];
}

export function ContactForm({ serviceOptions }: ContactFormProps) {
  const [fields, setFields] = useState<FormFields>(initialFields);
  const [status, setStatus] = useState<FormState>('idle');

  const update = (key: keyof FormFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    if (status !== 'idle') setStatus('idle');
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('sending');
    const endpoint = import.meta.env.VITE_CONTACT_ENDPOINT?.trim();

    if (!endpoint) {
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      setStatus('preview');
      return;
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, source: 'TRUVO website' }),
      });
      if (!response.ok) throw new Error('The form endpoint returned an error.');
      setStatus('sent');
      setFields(initialFields);
    } catch {
      setStatus('error');
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="contact-name">
            Your name <span>*</span>
          </label>
          <input
            id="contact-name"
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
            id="contact-email"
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
            id="contact-company"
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
            name="service"
            value={fields.service}
            onChange={(e) => update('service', e.target.value)}
          >
            <option value="">Choose a service</option>
            {serviceOptions.map((option) => (
              <option key={option}>{option}</option>
            ))}
            <option>Full marketing partnership</option>
            <option>Not sure yet</option>
          </select>
        </div>
        <div className="form-field form-field--full">
          <label htmlFor="contact-message">
            A little about your project <span>*</span>
          </label>
          <textarea
            id="contact-message"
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
        <p className="form-privacy">Your details are only used to respond to this enquiry.</p>
      </div>
      {status === 'sent' && (
        <p className="form-status form-status--success" role="status">
          <CheckCircle2 size={17} /> Thanks — your enquiry has been sent.
        </p>
      )}
      {status === 'preview' && (
        <p className="form-status" role="status">
          Preview mode: the form is validated, but no message was delivered. Add{' '}
          <code>VITE_CONTACT_ENDPOINT</code> to your <code>.env</code> file to connect your form
          provider or CRM.
        </p>
      )}
      {status === 'error' && (
        <p className="form-status form-status--error" role="alert">
          We couldn't send your enquiry. Please try again or check the form endpoint configuration.
        </p>
      )}
    </form>
  );
}

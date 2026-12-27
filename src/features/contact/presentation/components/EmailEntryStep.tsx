'use client';

import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react';
import { emailStepSchema } from '@/features/contact/domain/booking';

export interface EmailEntryStepProps {
  initialEmail: string;
  onContinue: (email: string) => void;
  onBack: () => void;
}

export function EmailEntryStep({ initialEmail, onContinue, onBack }: EmailEntryStepProps) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = emailStepSchema.safeParse({ email: email.trim() });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please enter a valid email address.');
      return;
    }
    setError('');
    onContinue(parsed.data.email);
  };

  return (
    <div className="cbf-step cbf-email-card" data-step="email">
      <button type="button" className="cbf-back-btn" onClick={onBack}>
        <ArrowLeft size={14} aria-hidden="true" />
        <span>BACK</span>
      </button>

      <div className="cbf-email-card__head">
        <span className="cbf-eyebrow">STEP 01 · EMAIL</span>
        <h3 className="cbf-email-card__title">Let&apos;s start with your email.</h3>
        <p className="cbf-email-card__sub">Where should we send your meeting confirmation?</p>
      </div>

      <form className="cbf-email-form" onSubmit={handleSubmit} noValidate>
        <div className="cbf-field">
          <label htmlFor="booking-email">
            Email address <span>*</span>
          </label>
          <div className="cbf-input-icon-wrap">
            <Mail size={16} className="cbf-input-icon" aria-hidden="true" />
            <input
              id="booking-email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              placeholder="you@company.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError('');
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'booking-email-error' : undefined}
              required
            />
          </div>
          {error && (
            <p id="booking-email-error" className="cbf-inline-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <p className="cbf-privacy">
          We use your details to answer you and arrange the meeting. See our{' '}
          <a href="/privacy-policy" target="_blank">
            Privacy Policy
          </a>
          .
        </p>

        <button type="submit" className="cbf-primary-btn">
          <span>CONTINUE</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

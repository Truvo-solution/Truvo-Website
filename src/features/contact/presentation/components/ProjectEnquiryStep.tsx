'use client';

import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, Calendar, Clock, Globe, Mail, Video } from 'lucide-react';
import { BookACallLink } from '@/shared/ui/BookACallLink';
import {
  bookingServices,
  lkrBudgetPresets,
  projectEnquirySchema,
  type HostMeetingProfile,
  type ProjectEnquiryFields,
  type SelectedMeetingSlot,
  type TimeFormatMode,
} from '@/features/contact/domain/booking';
import { EmailAvatar } from './EmailAvatar';
import { ContactChallenge } from './ContactChallenge';
import { env } from '@/shared/config/env';

export interface ProjectEnquiryStepProps {
  host: HostMeetingProfile;
  slot: SelectedMeetingSlot;
  timeFormat: TimeFormatMode;
  fields: ProjectEnquiryFields;
  submitting: boolean;
  submitError: string;
  onUpdateField: <K extends keyof ProjectEnquiryFields>(
    key: K,
    value: ProjectEnquiryFields[K],
  ) => void;
  onBackToCalendar: () => void;
  onChangeEmail: () => void;
  onSubmit: (
    validated: ProjectEnquiryFields,
    security: { challengeToken: string; website: string },
  ) => Promise<void>;
}

function formatSummaryDate(startUtc: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone,
  }).format(new Date(startUtc));
}

function formatSummaryTime(startUtc: string, timeZone: string, format: TimeFormatMode): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: format === '24h' ? '2-digit' : 'numeric',
    minute: '2-digit',
    hour12: format === '12h',
    timeZone,
  }).format(new Date(startUtc));
}

export function ProjectEnquiryStep({
  host,
  slot,
  timeFormat,
  fields,
  submitting,
  submitError,
  onUpdateField,
  onBackToCalendar,
  onChangeEmail,
  onSubmit,
}: ProjectEnquiryStepProps) {
  const [validationError, setValidationError] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [challengeVersion, setChallengeVersion] = useState(0);
  const [website, setWebsite] = useState('');
  const [customBudgetMode, setCustomBudgetMode] = useState(
    Boolean(
      fields.estimatedBudget &&
      !(lkrBudgetPresets as readonly string[]).includes(fields.estimatedBudget),
    ),
  );

  const selectedDateText = formatSummaryDate(slot.startUtc, host.timeZone);
  const selectedTimeText = formatSummaryTime(slot.startUtc, host.timeZone, timeFormat);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const parsed = projectEnquirySchema.safeParse(fields);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Please check the required fields.');
      return;
    }
    setValidationError('');
    if (env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !challengeToken) {
      setValidationError('Please complete the security check.');
      return;
    }
    await onSubmit(parsed.data, { challengeToken, website });
    setChallengeToken('');
    setChallengeVersion((version) => version + 1);
  };

  return (
    <div className="cbf-step cbf-enq-shell" data-step="enquiry">
      {/* LEFT COLUMN — BOOKING SUMMARY */}
      <aside className="cbf-enq-summary" aria-label="Booking summary">
        <div className="cbf-host-badge">
          <EmailAvatar email={fields.email} />
          <div className="cbf-host-badge__text">
            <p className="cbf-host-name">{fields.email}</p>
            <h3 className="cbf-event-title">{host.eventTitle}</h3>
          </div>
        </div>

        <dl className="cbf-summary-list">
          <div className="cbf-summary-row">
            <dt>
              <Calendar size={14} aria-hidden="true" />
              <span>Selected date</span>
            </dt>
            <dd>{selectedDateText}</dd>
          </div>
          <div className="cbf-summary-row">
            <dt>
              <Clock size={14} aria-hidden="true" />
              <span>Selected time</span>
            </dt>
            <dd>{selectedTimeText}</dd>
          </div>
          <div className="cbf-summary-row">
            <dt>
              <Clock size={14} aria-hidden="true" />
              <span>Duration</span>
            </dt>
            <dd>{host.durationMinutes} minutes</dd>
          </div>
          <div className="cbf-summary-row">
            <dt>
              <Video size={14} aria-hidden="true" />
              <span>Meeting platform</span>
            </dt>
            <dd>{host.platform}</dd>
          </div>
          <div className="cbf-summary-row">
            <dt>
              <Globe size={14} aria-hidden="true" />
              <span>Timezone</span>
            </dt>
            <dd>{host.timeZone}</dd>
          </div>
        </dl>

        {slot.reservationUid && (
          <p className="cbf-reservation-note">
            Slot temporarily held while you complete your brief.
          </p>
        )}

        <div className="cbf-summary-actions">
          <button
            type="button"
            className="cbf-back-btn"
            disabled={submitting}
            onClick={onBackToCalendar}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>BACK TO CALENDAR</span>
          </button>
          <button
            type="button"
            className="cbf-inline-action"
            disabled={submitting}
            onClick={onBackToCalendar}
          >
            Change selected time
          </button>
        </div>
      </aside>

      {/* RIGHT COLUMN — PROJECT ENQUIRY FORM */}
      <div className="cbf-enq-form-col">
        <div className="cbf-enq-head">
          <span className="cbf-eyebrow">STEP 03 · FINAL DETAILS</span>
          <h3 className="cbf-enq-title">PROJECT ENQUIRY</h3>
          <p className="cbf-enq-sub">
            Tell us a little about your project. We&apos;ll come prepared for our conversation.
          </p>
        </div>

        <form className="cbf-enq-form" onSubmit={handleSubmit} aria-busy={submitting} noValidate>
          <div className="cbf-form-grid">
            {/* 1. Full Name */}
            <div className="cbf-field">
              <label htmlFor="enquiry-full-name">
                Full Name <span>*</span>
              </label>
              <input
                id="enquiry-full-name"
                name="fullName"
                autoComplete="name"
                maxLength={120}
                disabled={submitting}
                placeholder="Your full name"
                value={fields.fullName}
                onChange={(event) => onUpdateField('fullName', event.target.value)}
                required
              />
            </div>

            {/* 2. Email Address (Read-only summary from STEP 1) */}
            <div className="cbf-field">
              <div className="cbf-field-label-row">
                <span>Email Address</span>
                <button
                  type="button"
                  className="cbf-change-email-btn"
                  disabled={submitting}
                  onClick={onChangeEmail}
                >
                  Change Email
                </button>
              </div>
              <div className="cbf-readonly-email" aria-label="Confirmed email address">
                <Mail size={14} aria-hidden="true" />
                <span>{fields.email}</span>
              </div>
            </div>

            {/* 3. Company / Brand Name */}
            <div className="cbf-field">
              <label htmlFor="enquiry-company">Company / Brand Name</label>
              <input
                id="enquiry-company"
                name="companyName"
                autoComplete="organization"
                maxLength={160}
                disabled={submitting}
                placeholder="Your company or brand"
                value={fields.companyName}
                onChange={(event) => onUpdateField('companyName', event.target.value)}
              />
            </div>

            {/* 4. Website URL */}
            <div className="cbf-field">
              <label htmlFor="enquiry-website">Website URL</label>
              <input
                id="enquiry-website"
                name="websiteUrl"
                type="url"
                autoComplete="url"
                maxLength={300}
                disabled={submitting}
                placeholder="https://yourbrand.com"
                value={fields.websiteUrl}
                onChange={(event) => onUpdateField('websiteUrl', event.target.value)}
              />
            </div>

            {/* 5. Service Interested In */}
            <div className="cbf-field">
              <label htmlFor="enquiry-service">
                Service Interested In <span>*</span>
              </label>
              <select
                id="enquiry-service"
                name="serviceInterestedIn"
                disabled={submitting}
                value={fields.serviceInterestedIn}
                onChange={(event) =>
                  onUpdateField(
                    'serviceInterestedIn',
                    event.target.value as ProjectEnquiryFields['serviceInterestedIn'],
                  )
                }
                required
              >
                {bookingServices.map((service) => (
                  <option key={service} value={service}>
                    {service}
                  </option>
                ))}
              </select>
            </div>

            {/* 6. Estimated Project Budget (LKR + Custom) */}
            <div className="cbf-field">
              <label htmlFor="enquiry-budget">Estimated Project Budget (LKR)</label>
              <select
                id="enquiry-budget"
                name="budgetPreset"
                disabled={submitting}
                value={customBudgetMode ? 'Custom' : fields.estimatedBudget}
                onChange={(event) => {
                  const val = event.target.value;
                  if (val === 'Custom') {
                    setCustomBudgetMode(true);
                    onUpdateField('estimatedBudget', '');
                  } else {
                    setCustomBudgetMode(false);
                    onUpdateField('estimatedBudget', val);
                  }
                }}
              >
                <option value="">Select budget range (optional)</option>
                {lkrBudgetPresets.map((preset) => (
                  <option key={preset} value={preset}>
                    {preset}
                  </option>
                ))}
              </select>
              {customBudgetMode && (
                <input
                  id="enquiry-budget-custom"
                  name="customBudget"
                  maxLength={120}
                  disabled={submitting}
                  placeholder="Enter custom budget in LKR (e.g. LKR 500,000)"
                  value={fields.estimatedBudget}
                  onChange={(event) => onUpdateField('estimatedBudget', event.target.value)}
                />
              )}
            </div>

            {/* 8. Contact Number */}
            <div className="cbf-field cbf-field--full">
              <label htmlFor="enquiry-phone">Contact Number</label>
              <input
                id="enquiry-phone"
                name="contactNumber"
                type="tel"
                autoComplete="tel"
                maxLength={40}
                disabled={submitting}
                placeholder="+94 77 000 0000"
                value={fields.contactNumber}
                onChange={(event) => onUpdateField('contactNumber', event.target.value)}
              />
            </div>

            {/* 7. Project Details */}
            <div className="cbf-field cbf-field--full">
              <label htmlFor="enquiry-details">
                Project Details <span>*</span>
              </label>
              <textarea
                id="enquiry-details"
                name="projectDetails"
                rows={4}
                maxLength={5000}
                disabled={submitting}
                placeholder="Tell us about your business, goals and what you would like to achieve."
                value={fields.projectDetails}
                onChange={(event) => onUpdateField('projectDetails', event.target.value)}
                required
              />
            </div>
          </div>

          {(validationError || submitError) && (
            <div className="cbf-error-banner" role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              <span>{validationError || submitError}</span>
            </div>
          )}

          <div className="contact-honeypot" aria-hidden="true">
            <label htmlFor="enquiry-website-confirm">Leave this field empty</label>
            <input
              id="enquiry-website-confirm"
              name="website"
              autoComplete="off"
              tabIndex={-1}
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </div>
          <p className="form-privacy">
            We use your details to respond to your enquiry and arrange your meeting through Cal.com.
            Read our{' '}
            <a href="/privacy" target="_blank" rel="noopener noreferrer">
              privacy policy
            </a>{' '}
            before submitting.
          </p>
          <ContactChallenge key={challengeVersion} onToken={setChallengeToken} />
          <div className="cbf-submit-row">
            <BookACallLink
              as="button"
              type="submit"
              variant="startProject"
              defaultLabel="CONFIRM PROJECT ENQUIRY"
              hoverLabel="LET'S TALK!"
              loadingLabel="CONFIRMING"
              engageOnLoading
              disabled={submitting}
              loading={submitting}
              ariaLabel="CONFIRM PROJECT ENQUIRY"
            />
          </div>
        </form>
      </div>
    </div>
  );
}

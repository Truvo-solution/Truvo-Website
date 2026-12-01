'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  LoaderCircle,
  Mail,
  RefreshCw,
  RotateCcw,
  Video,
} from 'lucide-react';
import type {
  BookingSubmitResponse,
  ProjectEnquiryFields,
} from '@/features/contact/domain/booking';

export interface BookingSuccessProps {
  result: BookingSubmitResponse;
  enquiry: ProjectEnquiryFields;
  onRetryNotification: () => Promise<void>;
  onReset: () => void;
}

export function BookingSuccess({
  result,
  enquiry,
  onRetryNotification,
  onReset,
}: BookingSuccessProps) {
  const [retrying, setRetrying] = useState(false);
  const { booking, notification } = result;

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await onRetryNotification();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="cbf-step cbf-success-card" data-step="success">
      <div className="cbf-success-badge">
        <CheckCircle2 size={28} aria-hidden="true" />
      </div>

      <span className="cbf-eyebrow">BOOKING CONFIRMED</span>
      <h3 className="cbf-success-title">We&apos;re on the calendar.</h3>
      <p className="cbf-success-sub">
        Your {booking.eventTitle.toLowerCase()} with {booking.hostName} is confirmed. Cal.com has
        dispatched your meeting confirmation to <strong>{enquiry.email}</strong>.
      </p>

      <div className="cbf-success-grid">
        <div className="cbf-success-item">
          <span>
            <Calendar size={14} aria-hidden="true" /> Date
          </span>
          <strong>{booking.meetingDateLabel}</strong>
        </div>
        <div className="cbf-success-item">
          <span>
            <Clock size={14} aria-hidden="true" /> Time
          </span>
          <strong>
            {booking.meetingTimeLabel} ({booking.durationMinutes} min)
          </strong>
        </div>
        <div className="cbf-success-item">
          <span>
            <Globe size={14} aria-hidden="true" /> Timezone
          </span>
          <strong>{booking.timeZone}</strong>
        </div>
        <div className="cbf-success-item">
          <span>
            <Mail size={14} aria-hidden="true" /> Reference
          </span>
          <strong>{booking.uid}</strong>
        </div>
      </div>

      <div className="cbf-meet-box">
        <div className="cbf-meet-box__meta">
          <Video size={16} aria-hidden="true" />
          <div>
            <span>MEETING PLATFORM</span>
            <strong>{booking.platform}</strong>
          </div>
        </div>
        <a
          href={booking.meetingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="cbf-primary-btn cbf-primary-btn--sm"
        >
          <span>JOIN GOOGLE MEET</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </div>

      {notification.status === 'sent' && (
        <p className="cbf-notif-banner cbf-notif-banner--ok" role="status">
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>Your project enquiry was also delivered to the TRUVO team.</span>
        </p>
      )}

      {notification.status === 'failed' && (
        <div className="cbf-notif-banner cbf-notif-banner--warn" role="alert">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>{notification.message}</span>
          <button
            type="button"
            className="cbf-retry-btn"
            disabled={retrying}
            onClick={() => void handleRetry()}
          >
            {retrying ? (
              <LoaderCircle size={13} className="spin" aria-hidden="true" />
            ) : (
              <RefreshCw size={13} aria-hidden="true" />
            )}
            <span>{retrying ? 'Retrying…' : 'Retry notification'}</span>
          </button>
        </div>
      )}

      <button type="button" className="cbf-back-btn cbf-success-reset" onClick={onReset}>
        <RotateCcw size={14} aria-hidden="true" />
        <span>DONE · RETURN TO LET&apos;S TALK</span>
      </button>
    </div>
  );
}

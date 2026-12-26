'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Calendar, Mail, RotateCcw } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import {
  consumePendingBookingFlow,
  OPEN_BOOKING_EVENT,
} from '@/shared/lib/browser/navigation';
import {
  BOOKING_DURATION_MINUTES,
  BOOKING_PLATFORM,
  BOOKING_TIME_ZONE,
  type BookingFlowStep,
  type BookingSubmitResponse,
  type CalendarViewMode,
  type HostMeetingProfile,
  type ProjectEnquiryFields,
  type SelectedMeetingSlot,
  type SlotReservationResult,
  type TimeFormatMode,
} from '@/features/contact/domain/booking';
import { EmailEntryStep } from './EmailEntryStep';
import { BookingCalendarStep } from './BookingCalendarStep';
import { ProjectEnquiryStep } from './ProjectEnquiryStep';
import { BookingSuccess } from './BookingSuccess';

export interface ContactBookingFlowProps {
  email: string;
}

const DEFAULT_HOST: HostMeetingProfile = {
  hostName: 'TRUVO',
  eventTitle: '15 Min Meeting',
  durationMinutes: BOOKING_DURATION_MINUTES,
  platform: BOOKING_PLATFORM,
  timeZone: BOOKING_TIME_ZONE,
  googleMeetConfigured: true,
};

const INITIAL_ENQUIRY: ProjectEnquiryFields = {
  fullName: '',
  email: '',
  companyName: '',
  websiteUrl: '',
  serviceInterestedIn: 'Digital Marketing',
  estimatedBudget: '',
  projectDetails: '',
  contactNumber: '',
};

const STEP_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ContactBookingFlow({ email }: ContactBookingFlowProps) {
  const prefersReducedMotion = useReducedMotion();

  // Step 0 intro/talk animation states
  const [step, setStep] = useState<BookingFlowStep>('intro');
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [isButtonHovered, setIsButtonHovered] = useState(false);

  // Persistent multi-step booking state
  const [host, setHost] = useState<HostMeetingProfile>(DEFAULT_HOST);
  const [selectedSlot, setSelectedSlot] = useState<SelectedMeetingSlot | null>(null);
  const [enquiry, setEnquiry] = useState<ProjectEnquiryFields>(INITIAL_ENQUIRY);
  const [timeFormat, setTimeFormat] = useState<TimeFormatMode>('12h');
  const [calendarView, setCalendarView] = useState<CalendarViewMode>('month');

  // Submission & confirmation state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookingResult, setBookingResult] = useState<BookingSubmitResponse | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const submittingRef = useRef(false);
  const activeReservationRef = useRef<string | undefined>(undefined);
  const completedRef = useRef(false);

  useEffect(() => {
    if (step === 'intro' || step === 'talk') return;
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < 0 || rect.top > window.innerHeight * 0.5) {
      const reduced =
        Boolean(prefersReducedMotion) ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  }, [step, prefersReducedMotion]);

  const clearRevealTimer = useCallback(() => {
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  }, []);

  const releaseReservationIfActive = useCallback(async (uid?: string) => {
    const targetUid = uid ?? activeReservationRef.current;
    if (!targetUid) return;
    if (targetUid === activeReservationRef.current) {
      activeReservationRef.current = undefined;
    }
    try {
      await fetch(`/api/booking/reservations?uid=${encodeURIComponent(targetUid)}`, {
        method: 'DELETE',
        keepalive: true,
      });
    } catch {
      // Best-effort cleanup.
    }
  }, []);

  useEffect(() => {
    return () => {
      clearRevealTimer();
      if (!completedRef.current && activeReservationRef.current) {
        void releaseReservationIfActive(activeReservationRef.current);
      }
    };
  }, [clearRevealTimer, releaseReservationIfActive]);

  const handleStageClick = useCallback(() => {
    if (isClicked) return;
    clearRevealTimer();
    setIsHovered(false);
    setIsClicked(true);

    const reduced =
      Boolean(prefersReducedMotion) ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (reduced) {
      setStep('talk');
      return;
    }

    revealTimerRef.current = window.setTimeout(() => {
      setStep('talk');
      revealTimerRef.current = null;
    }, 500);
  }, [clearRevealTimer, isClicked, prefersReducedMotion]);

  const handleOpenEmailStep = useCallback(() => {
    setIsButtonHovered(false);
    setSubmitError('');
    setStep('email');
  }, []);

  useEffect(() => {
    const openFromExternalTrigger = () => {
      clearRevealTimer();
      setIsHovered(false);
      setIsClicked(true);
      setIsButtonHovered(false);
      setSubmitError('');
      setStep((current) => (current === 'intro' || current === 'talk' ? 'email' : current));
    };

    let rafId: number | null = null;
    if (consumePendingBookingFlow()) {
      rafId = window.requestAnimationFrame(openFromExternalTrigger);
    }

    window.addEventListener(OPEN_BOOKING_EVENT, openFromExternalTrigger);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener(OPEN_BOOKING_EVENT, openFromExternalTrigger);
    };
  }, [clearRevealTimer]);

  const handleEmailContinue = useCallback((validatedEmail: string) => {
    setEnquiry((current) => ({ ...current, email: validatedEmail }));
    setSubmitError('');
    setStep('calendar');
  }, []);

  const handleSlotSelected = useCallback(
    async (slot: SelectedMeetingSlot, resolvedHost: HostMeetingProfile) => {
      setHost(resolvedHost);
      if (activeReservationRef.current) {
        await releaseReservationIfActive(activeReservationRef.current);
      }

      const response = await fetch('/api/booking/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slotStart: slot.startUtc,
          slotDuration: resolvedHost.durationMinutes,
        }),
      });

      const data = (await response.json()) as SlotReservationResult & { message?: string };
      if (!response.ok) {
        throw new Error(
          data.message ?? 'That time slot is no longer available. Please choose another time.',
        );
      }

      const nextSlot: SelectedMeetingSlot = {
        date: slot.date,
        startUtc: slot.startUtc,
        endUtc: data.slotEnd,
        reservationUid: data.reservationUid,
        reservationUntil: data.reservationUntil,
      };
      activeReservationRef.current = data.reservationUid;
      setSelectedSlot(nextSlot);
      setSubmitError('');
      setStep('enquiry');
    },
    [releaseReservationIfActive],
  );

  const handleUpdateEnquiryField = useCallback(
    <K extends keyof ProjectEnquiryFields>(key: K, value: ProjectEnquiryFields[K]) => {
      setEnquiry((current) => ({ ...current, [key]: value }));
      setSubmitError('');
    },
    [],
  );

  const handleBackToCalendar = useCallback(() => {
    if (activeReservationRef.current) {
      void releaseReservationIfActive(activeReservationRef.current);
      setSelectedSlot((current) =>
        current ? { ...current, reservationUid: undefined, reservationUntil: undefined } : null,
      );
    }
    setSubmitError('');
    setStep('calendar');
  }, [releaseReservationIfActive]);

  const handleSubmitEnquiry = useCallback(
    async (validatedEnquiry: ProjectEnquiryFields) => {
      if (submittingRef.current || !selectedSlot) return;
      submittingRef.current = true;
      setSubmitting(true);
      setSubmitError('');

      try {
        const response = await fetch('/api/booking/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            enquiry: validatedEnquiry,
            slot: selectedSlot,
            timeZone: host.timeZone,
          }),
        });
        const data = (await response.json()) as BookingSubmitResponse & {
          code?: string;
          message?: string;
        };

        if (!response.ok) {
          setSubmitError(
            data.message ?? 'We could not confirm your booking right now. Please try again.',
          );
          return;
        }

        completedRef.current = true;
        activeReservationRef.current = undefined;
        setEnquiry(validatedEnquiry);
        setBookingResult(data);
        setStep('success');
      } catch {
        setSubmitError(
          'Network error while confirming your booking. Please try again or email us directly.',
        );
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [host.timeZone, selectedSlot],
  );

  const handleRetryNotification = useCallback(async () => {
    if (!bookingResult) return;
    const response = await fetch('/api/booking/retry-notification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        enquiry,
        booking: {
          uid: bookingResult.booking.uid,
          startUtc: bookingResult.booking.startUtc,
          endUtc: bookingResult.booking.endUtc,
          meetingDateLabel: bookingResult.booking.meetingDateLabel,
          meetingTimeLabel: bookingResult.booking.meetingTimeLabel,
          timeZone: bookingResult.booking.timeZone,
          meetingUrl: bookingResult.booking.meetingUrl,
          hostName: bookingResult.booking.hostName,
          eventTitle: bookingResult.booking.eventTitle,
        },
      }),
    });

    if (!response.ok) return;
    const data = (await response.json()) as {
      notification: BookingSubmitResponse['notification'];
    };
    setBookingResult((current) =>
      current ? { ...current, notification: data.notification } : current,
    );
  }, [bookingResult, enquiry]);

  const handleReset = useCallback(() => {
    clearRevealTimer();
    if (!completedRef.current && activeReservationRef.current) {
      void releaseReservationIfActive(activeReservationRef.current);
    }
    completedRef.current = false;
    setStep('intro');
    setIsClicked(false);
    setIsHovered(false);
    setIsButtonHovered(false);
    setSelectedSlot(null);
    setBookingResult(null);
    setSubmitError('');
  }, [clearRevealTimer, releaseReservationIfActive]);

  const handleTriggerPointerEnter = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'touch' || isClicked) return;
    setIsHovered(true);
  };

  const handleTriggerPointerLeave = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'touch') return;
    setIsHovered(false);
  };

  const handleBookPointerEnter = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'touch') return;
    setIsButtonHovered(true);
  };

  const handleBookPointerLeave = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'touch') return;
    setIsButtonHovered(false);
  };

  const isFlowActive = step !== 'intro' && step !== 'talk';
  const showSuccess = step === 'talk';
  const stageState = isFlowActive
    ? step
    : showSuccess
      ? 'success'
      : isClicked
        ? 'clicked'
        : isHovered
          ? 'hovered'
          : 'idle';

  const stepMotion = prefersReducedMotion
    ? {
        initial: { opacity: 1 },
        animate: { opacity: 1 },
        exit: { opacity: 1 },
        transition: { duration: 0 },
      }
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -14 },
        transition: { duration: 0.36, ease: STEP_EASE },
      };

  return (
    <section
      ref={sectionRef}
      className={cn('lwt-section section-dark', isFlowActive && 'lwt-section--flow')}
      id="contact"
      aria-labelledby="contact-heading"
      data-stage={stageState}
    >
      <div className={cn('lwt-stage', isFlowActive && 'lwt-stage--flow')}>
        <div
          className={cn(
            'lwt-stage__ambient',
            (isHovered || showSuccess || isFlowActive) && 'lwt-stage__ambient--active',
          )}
          aria-hidden="true"
        />

        <div
          className={cn(
            'lwt-expand-wave',
            isClicked && 'lwt-expand-wave--active',
            (showSuccess || isFlowActive) && 'lwt-expand-wave--settled',
          )}
          aria-hidden="true"
        />

        <div className="container lwt-stage__inner">
          <AnimatePresence mode="wait">
            {!isFlowActive ? (
              <motion.div
                key="stage-hero"
                className="lwt-hero-grid"
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -18 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.32, ease: STEP_EASE }}
              >
                {/* PHASE 0A — LET'S WORK TOGETHER */}
                <div
                  className={cn(
                    'lwt-initial',
                    isHovered && !isClicked && 'lwt-initial--hovered',
                    isClicked && 'lwt-initial--clicked',
                    showSuccess && 'lwt-initial--hidden',
                  )}
                  aria-hidden={showSuccess}
                >
                  <div className="lwt-status">
                    <span className="lwt-status__indicator" aria-hidden="true">
                      <span className="lwt-status__ping" />
                      <span className="lwt-status__dot" />
                    </span>
                    <span className="lwt-status__text">AVAILABLE FOR PROJECTS</span>
                  </div>

                  <div className="lwt-trigger-row">
                    <span className="lwt-line lwt-line--left" aria-hidden="true" />

                    <button
                      type="button"
                      className="lwt-trigger"
                      tabIndex={showSuccess ? -1 : 0}
                      onClick={handleStageClick}
                      onPointerEnter={handleTriggerPointerEnter}
                      onPointerLeave={handleTriggerPointerLeave}
                      onFocus={() => {
                        if (!isClicked) setIsHovered(true);
                      }}
                      onBlur={() => setIsHovered(false)}
                      aria-label="Let's work together — open call booking and conversation options"
                    >
                      <h2 id="contact-heading" className="lwt-headline">
                        <span className="lwt-headline__mask">
                          <span className="lwt-headline__line lwt-headline__line--top">
                            LET&apos;S WORK
                          </span>
                        </span>
                        <span className="lwt-headline__row">
                          <span className="lwt-headline__mask">
                            <span className="lwt-headline__line lwt-headline__line--bottom">
                              TOGETHER
                            </span>
                          </span>
                          <span className="lwt-circle" aria-hidden="true">
                            <span className="lwt-circle__fill" />
                            <span className="lwt-circle__ring" />
                            <ArrowUpRight className="lwt-circle__icon" strokeWidth={1.75} />
                          </span>
                        </span>
                      </h2>
                    </button>

                    <span className="lwt-line lwt-line--right" aria-hidden="true" />
                  </div>

                  <div className="lwt-intro-foot">
                    <p className="lwt-intro-copy">
                      Have a project in mind? Start a conversation and book a 15-minute intro call.
                    </p>
                    <div className="lwt-intro-links">
                      <a
                        href={`mailto:${email}`}
                        className="lwt-inline-link"
                        tabIndex={showSuccess ? -1 : 0}
                      >
                        <Mail size={14} aria-hidden="true" />
                        <span>{email}</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* PHASE 0B — PERFECT / LET'S TALK */}
                <div
                  className={cn(
                    'lwt-success',
                    showSuccess && 'lwt-success--visible',
                    isButtonHovered && 'lwt-success--btn-hovered',
                  )}
                  role="region"
                  aria-label="Book a call or start a conversation"
                  aria-hidden={!showSuccess}
                >
                  <span className="lwt-success__eyebrow">PERFECT</span>
                  <h3 className="lwt-success__title">LET&apos;S TALK</h3>

                  <div className="lwt-book-wrap">
                    <span className="lwt-book-line lwt-book-line--left" aria-hidden="true" />

                    <button
                      type="button"
                      className="lwt-book-btn"
                      tabIndex={showSuccess ? 0 : -1}
                      onClick={handleOpenEmailStep}
                      onPointerEnter={handleBookPointerEnter}
                      onPointerLeave={handleBookPointerLeave}
                      onFocus={() => setIsButtonHovered(true)}
                      onBlur={() => setIsButtonHovered(false)}
                    >
                      <span className="lwt-book-btn__fill" aria-hidden="true" />
                      <span className="lwt-book-btn__content">
                        <Calendar className="lwt-book-btn__cal" size={16} aria-hidden="true" />
                        <span>BOOK A CALL</span>
                        <ArrowUpRight
                          className="lwt-book-btn__arrow"
                          size={16}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    <span className="lwt-book-line lwt-book-line--right" aria-hidden="true" />
                  </div>

                  <span className="lwt-success__meta">15 MIN INTRO CALL</span>

                  <div className="lwt-success__actions">
                    <a
                      href={`mailto:${email}`}
                      className="lwt-inline-link"
                      tabIndex={showSuccess ? 0 : -1}
                    >
                      <Mail size={14} aria-hidden="true" />
                      <span>{email}</span>
                    </a>
                    <span className="lwt-inline-sep" aria-hidden="true" />
                    <button
                      type="button"
                      className="lwt-inline-link lwt-inline-link--muted"
                      tabIndex={showSuccess ? 0 : -1}
                      onClick={handleReset}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>BACK</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : step === 'email' ? (
              <motion.div key="step-email" className="cbf-frame" {...stepMotion}>
                <h2 id="contact-heading" className="sr-only">
                  Book a call with TRUVO
                </h2>
                <EmailEntryStep
                  initialEmail={enquiry.email}
                  onContinue={handleEmailContinue}
                  onBack={() => setStep('talk')}
                />
              </motion.div>
            ) : step === 'calendar' ? (
              <motion.div key="step-calendar" className="cbf-frame cbf-frame--wide" {...stepMotion}>
                <h2 id="contact-heading" className="sr-only">
                  Select a meeting date and time
                </h2>
                <BookingCalendarStep
                  email={enquiry.email}
                  selectedSlot={selectedSlot}
                  timeFormat={timeFormat}
                  viewMode={calendarView}
                  onChangeTimeFormat={setTimeFormat}
                  onChangeViewMode={setCalendarView}
                  onHostResolved={setHost}
                  onSlotSelected={handleSlotSelected}
                  onBackToEmail={() => setStep('email')}
                />
              </motion.div>
            ) : step === 'enquiry' && selectedSlot ? (
              <motion.div key="step-enquiry" className="cbf-frame cbf-frame--wide" {...stepMotion}>
                <h2 id="contact-heading" className="sr-only">
                  Project enquiry and booking details
                </h2>
                <ProjectEnquiryStep
                  host={host}
                  slot={selectedSlot}
                  timeFormat={timeFormat}
                  fields={enquiry}
                  submitting={submitting}
                  submitError={submitError}
                  onUpdateField={handleUpdateEnquiryField}
                  onBackToCalendar={handleBackToCalendar}
                  onChangeEmail={() => setStep('email')}
                  onSubmit={handleSubmitEnquiry}
                />
              </motion.div>
            ) : step === 'success' && bookingResult ? (
              <motion.div key="step-success" className="cbf-frame" {...stepMotion}>
                <h2 id="contact-heading" className="sr-only">
                  Booking confirmed
                </h2>
                <BookingSuccess
                  result={bookingResult}
                  enquiry={enquiry}
                  onRetryNotification={handleRetryNotification}
                  onReset={handleReset}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns3,
  Globe,
  LayoutGrid,
  LoaderCircle,
  RefreshCw,
  Rows3,
  Video,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import {
  BOOKING_DURATION_MINUTES,
  BOOKING_PLATFORM,
  BOOKING_TIME_ZONE,
  type AvailabilityResult,
  type AvailableSlot,
  type CalendarViewMode,
  type HostMeetingProfile,
  type SelectedMeetingSlot,
  type TimeFormatMode,
} from '@/features/contact/domain/booking';
import { EmailAvatar } from './EmailAvatar';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

const DEFAULT_HOST: HostMeetingProfile = {
  hostName: 'TRUVO',
  eventTitle: '15 Min Meeting',
  durationMinutes: BOOKING_DURATION_MINUTES,
  platform: BOOKING_PLATFORM,
  timeZone: BOOKING_TIME_ZONE,
  googleMeetConfigured: true,
};

function getTodayPartsInTimeZone(timeZone: string): {
  year: number;
  month: number;
  day: number;
  iso: string;
} {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).formatToParts(new Date());

  const year = Number(parts.find((p) => p.type === 'year')?.value ?? new Date().getFullYear());
  const month =
    Number(parts.find((p) => p.type === 'month')?.value ?? new Date().getMonth() + 1) - 1;
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? new Date().getDate());
  const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, iso };
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getMonthRange(year: number, month: number): { start: string; end: string } {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return {
    start: toIsoDate(year, month, 1),
    end: toIsoDate(year, month, lastDay),
  };
}

function formatSlotTime(startUtc: string, timeZone: string, format: TimeFormatMode): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: format === '24h' ? '2-digit' : 'numeric',
    minute: '2-digit',
    hour12: format === '12h',
    timeZone,
  }).format(new Date(startUtc));
}

function formatShortDayHeader(isoDate: string): { weekday: string; dayNum: string; full: string } {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(
    date,
  );
  const dayNum = String(day ?? 1).padStart(2, '0');
  const full = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  return { weekday, dayNum, full };
}

export interface BookingCalendarStepProps {
  email: string;
  selectedSlot: SelectedMeetingSlot | null;
  timeFormat: TimeFormatMode;
  viewMode: CalendarViewMode;
  onChangeTimeFormat: (format: TimeFormatMode) => void;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  onHostResolved: (host: HostMeetingProfile) => void;
  onSlotSelected: (slot: SelectedMeetingSlot, host: HostMeetingProfile) => Promise<void>;
  onBackToEmail: () => void;
}

export function BookingCalendarStep({
  email,
  selectedSlot,
  timeFormat,
  viewMode,
  onChangeTimeFormat,
  onChangeViewMode,
  onHostResolved,
  onSlotSelected,
  onBackToEmail,
}: BookingCalendarStepProps) {
  const prefersReducedMotion = useReducedMotion();
  const today = useMemo(() => getTodayPartsInTimeZone(BOOKING_TIME_ZONE), []);

  const initialYear = selectedSlot ? Number(selectedSlot.date.slice(0, 4)) : today.year;
  const initialMonth = selectedSlot ? Number(selectedSlot.date.slice(5, 7)) - 1 : today.month;

  const [displayYear, setDisplayYear] = useState(initialYear);
  const [displayMonth, setDisplayMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState<string>(selectedSlot?.date ?? today.iso);
  const [host, setHost] = useState<HostMeetingProfile>(DEFAULT_HOST);
  const [slotsByDate, setSlotsByDate] = useState<Record<string, AvailableSlot[]>>({});
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [reservingSlotUtc, setReservingSlotUtc] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);

  const requestKey = `${displayYear}-${displayMonth}-${reloadNonce}`;
  const loading = loadedKey !== requestKey;

  const handleRetryAvailability = useCallback(() => {
    setErrorMessage('');
    setReloadNonce((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { start, end } = getMonthRange(displayYear, displayMonth);
    const params = new URLSearchParams({
      start,
      end,
      timeZone: BOOKING_TIME_ZONE,
    });

    fetch(`/api/booking/availability?${params.toString()}`, {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = (await response.json()) as AvailabilityResult & { message?: string };
        if (controller.signal.aborted) return;
        if (!response.ok) {
          setSlotsByDate({});
          setErrorMessage(
            data.message ?? 'Could not load available times from Cal.com. Please try again.',
          );
          setLoadedKey(requestKey);
          return;
        }
        const resolvedHost = data.host ?? DEFAULT_HOST;
        setHost(resolvedHost);
        onHostResolved(resolvedHost);
        const nextSlots = data.slotsByDate ?? {};
        setSlotsByDate(nextSlots);
        setErrorMessage('');

        const availableDates = Object.keys(nextSlots).sort();
        setSelectedDate((current) => {
          if (current && nextSlots[current]?.length) return current;
          if (availableDates.length > 0) return availableDates[0];
          return current.startsWith(`${displayYear}-${String(displayMonth + 1).padStart(2, '0')}`)
            ? current
            : start;
        });
        setLoadedKey(requestKey);
      })
      .catch((error: unknown) => {
        if (
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === 'AbortError')
        ) {
          return;
        }
        setSlotsByDate({});
        setErrorMessage('Unable to reach the availability service. Please try again.');
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [displayYear, displayMonth, requestKey, onHostResolved]);

  const monthTitle = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(displayYear, displayMonth, 1, 12, 0, 0)));
  }, [displayYear, displayMonth]);

  const isCurrentMonth = displayYear === today.year && displayMonth === today.month;

  const handlePrevMonth = () => {
    if (isCurrentMonth) return;
    setWeekOffset(0);
    if (displayMonth === 0) {
      setDisplayYear((y) => y - 1);
      setDisplayMonth(11);
    } else {
      setDisplayMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setWeekOffset(0);
    if (displayMonth === 11) {
      setDisplayYear((y) => y + 1);
      setDisplayMonth(0);
    } else {
      setDisplayMonth((m) => m + 1);
    }
  };

  const monthCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(displayYear, displayMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(displayYear, displayMonth + 1, 0)).getUTCDate();
    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIsoDate(displayYear, displayMonth, d), day: d });
    }
    return cells;
  }, [displayYear, displayMonth]);

  const weekDates = useMemo(() => {
    const [sy, sm, sd] = selectedDate.split('-').map(Number);
    const anchor = new Date(Date.UTC(sy || displayYear, (sm || displayMonth + 1) - 1, sd || 1));
    anchor.setUTCDate(anchor.getUTCDate() - anchor.getUTCDay() + weekOffset * 7);
    const days: Array<{ iso: string; day: number; weekday: string }> = [];
    for (let i = 0; i < 7; i++) {
      const current = new Date(anchor);
      current.setUTCDate(anchor.getUTCDate() + i);
      const iso = toIsoDate(current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate());
      days.push({
        iso,
        day: current.getUTCDate(),
        weekday: WEEKDAYS[i],
      });
    }
    return days;
  }, [selectedDate, displayYear, displayMonth, weekOffset]);

  const columnDates = useMemo(() => {
    const available = Object.keys(slotsByDate).sort();
    return available.slice(0, 4);
  }, [slotsByDate]);

  const activeSlots = slotsByDate[selectedDate] ?? [];
  const selectedDateHeader = formatShortDayHeader(selectedDate);

  const handleChooseSlot = async (slot: AvailableSlot) => {
    if (reservingSlotUtc) return;
    setReservingSlotUtc(slot.startUtc);
    setErrorMessage('');
    try {
      await onSlotSelected(
        {
          date: slot.date,
          startUtc: slot.startUtc,
        },
        host,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not hold that time slot. Please choose another available time.',
      );
    } finally {
      setReservingSlotUtc(null);
    }
  };

  return (
    <div className="cbf-step cbf-cal-shell" data-step="calendar">
      {/* LEFT COLUMN — MEETING INFORMATION */}
      <aside className="cbf-cal-info" aria-label="Meeting information">
        <button type="button" className="cbf-back-btn" onClick={onBackToEmail}>
          <ArrowLeft size={14} aria-hidden="true" />
          <span>CHANGE EMAIL</span>
        </button>

        <div className="cbf-host-badge">
          <EmailAvatar email={email} />
          <div className="cbf-host-badge__text">
            <p className="cbf-host-name">{email}</p>
            <h3 className="cbf-event-title">{host.eventTitle}</h3>
          </div>
        </div>

        <ul className="cbf-meta-list">
          <li>
            <Clock size={15} aria-hidden="true" />
            <span>{host.durationMinutes}m</span>
          </li>
          <li>
            <Video size={15} aria-hidden="true" />
            <span>{host.platform}</span>
          </li>
          <li>
            <Globe size={15} aria-hidden="true" />
            <span>{host.timeZone}</span>
          </li>
        </ul>

        {host.configurationWarning && (
          <div className="cbf-config-alert" role="alert">
            <AlertCircle size={15} aria-hidden="true" />
            <span>{host.configurationWarning}</span>
          </div>
        )}
      </aside>

      {/* MIDDLE COLUMN — CALENDAR */}
      <div className="cbf-cal-main">
        <div className="cbf-cal-toolbar">
          <div className="cbf-cal-month-nav">
            <h4 className="cbf-cal-month-title">{monthTitle}</h4>
            <div className="cbf-cal-arrows">
              <button
                type="button"
                className="cbf-icon-btn"
                onClick={handlePrevMonth}
                disabled={isCurrentMonth || loading}
                aria-label="Previous month"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="cbf-icon-btn"
                onClick={handleNextMonth}
                disabled={loading}
                aria-label="Next month"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="cbf-view-switch" role="group" aria-label="Calendar view">
            <button
              type="button"
              className={cn('cbf-view-btn', viewMode === 'month' && 'cbf-view-btn--active')}
              aria-pressed={viewMode === 'month'}
              onClick={() => onChangeViewMode('month')}
            >
              <LayoutGrid size={13} aria-hidden="true" />
              <span>Monthly</span>
            </button>
            <button
              type="button"
              className={cn('cbf-view-btn', viewMode === 'week' && 'cbf-view-btn--active')}
              aria-pressed={viewMode === 'week'}
              onClick={() => onChangeViewMode('week')}
            >
              <Rows3 size={13} aria-hidden="true" />
              <span>Weekly</span>
            </button>
            <button
              type="button"
              className={cn('cbf-view-btn', viewMode === 'column' && 'cbf-view-btn--active')}
              aria-pressed={viewMode === 'column'}
              onClick={() => onChangeViewMode('column')}
            >
              <Columns3 size={13} aria-hidden="true" />
              <span>Column</span>
            </button>
          </div>
        </div>

        {viewMode === 'month' && (
          <div className="cbf-cal-grid-wrap">
            <div className="cbf-weekdays" aria-hidden="true">
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="cbf-month-grid" role="grid" aria-label={monthTitle}>
              {monthCells.map((cell, index) => {
                if (!cell) {
                  return (
                    <span key={`empty-${index}`} className="cbf-day-empty" aria-hidden="true" />
                  );
                }
                const daySlots = slotsByDate[cell.iso] ?? [];
                const isPast = cell.iso < today.iso;
                const isAvailable = !isPast && daySlots.length > 0;
                const isSelected = cell.iso === selectedDate;
                const isToday = cell.iso === today.iso;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={!isAvailable}
                    className={cn(
                      'cbf-day-cell',
                      isAvailable && 'cbf-day-cell--available',
                      isSelected && 'cbf-day-cell--selected',
                      isToday && 'cbf-day-cell--today',
                    )}
                    aria-label={`${formatShortDayHeader(cell.iso).full}${isAvailable ? `, ${daySlots.length} available times` : ', unavailable'}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDate(cell.iso)}
                  >
                    <span>{cell.day}</span>
                    {isToday && <i className="cbf-today-dot" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {viewMode === 'week' && (
          <div className="cbf-week-view">
            <div className="cbf-week-nav">
              <button
                type="button"
                className="cbf-inline-action"
                onClick={() => setWeekOffset((w) => w - 1)}
              >
                <ChevronLeft size={14} aria-hidden="true" />
                <span>Previous week</span>
              </button>
              <button
                type="button"
                className="cbf-inline-action"
                onClick={() => setWeekOffset((w) => w + 1)}
              >
                <span>Next week</span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
            <div className="cbf-week-strip">
              {weekDates.map((item) => {
                const count = (slotsByDate[item.iso] ?? []).length;
                const isPast = item.iso < today.iso;
                const isAvailable = !isPast && count > 0;
                const isSelected = item.iso === selectedDate;
                const isToday = item.iso === today.iso;

                return (
                  <button
                    key={item.iso}
                    type="button"
                    disabled={!isAvailable}
                    className={cn(
                      'cbf-week-card',
                      isAvailable && 'cbf-week-card--available',
                      isSelected && 'cbf-week-card--selected',
                    )}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDate(item.iso)}
                  >
                    <span className="cbf-week-card__day">{item.weekday}</span>
                    <span className="cbf-week-card__num">{item.day}</span>
                    <span className="cbf-week-card__meta">
                      {isAvailable ? `${count} slots` : isToday ? 'Today' : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {viewMode === 'column' && (
          <div className="cbf-column-view">
            {loading ? (
              <div className="cbf-slots-loading">
                <LoaderCircle size={18} className="spin" aria-hidden="true" />
                <span>Loading available columns…</span>
              </div>
            ) : columnDates.length === 0 ? (
              <div className="cbf-empty-state">
                <CalendarIcon size={18} aria-hidden="true" />
                <p>No open dates found in {monthTitle}. Try the next month.</p>
              </div>
            ) : (
              <div className="cbf-columns-grid">
                {columnDates.map((iso) => {
                  const header = formatShortDayHeader(iso);
                  const daySlots = slotsByDate[iso] ?? [];
                  return (
                    <div key={iso} className="cbf-col-day">
                      <div className="cbf-col-day__head">
                        <span>{header.weekday}</span>
                        <strong>{header.dayNum}</strong>
                      </div>
                      <div className="cbf-col-day__list">
                        {daySlots.slice(0, 6).map((slot) => {
                          const isBusy = reservingSlotUtc === slot.startUtc;
                          const isSelected = selectedSlot?.startUtc === slot.startUtc;
                          return (
                            <button
                              key={slot.startUtc}
                              type="button"
                              disabled={Boolean(reservingSlotUtc)}
                              className={cn(
                                'cbf-slot-btn cbf-slot-btn--compact',
                                isSelected && 'cbf-slot-btn--selected',
                              )}
                              onClick={() => {
                                setSelectedDate(iso);
                                void handleChooseSlot(slot);
                              }}
                            >
                              {isBusy ? (
                                <LoaderCircle size={14} className="spin" aria-hidden="true" />
                              ) : (
                                formatSlotTime(slot.startUtc, host.timeZone, timeFormat)
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT COLUMN — AVAILABLE TIMES */}
      <div className="cbf-cal-slots" aria-label="Available meeting times">
        <div className="cbf-slots-head">
          <div className="cbf-slots-date">
            <span className="cbf-slots-date__day">{selectedDateHeader.weekday}</span>
            <strong className="cbf-slots-date__num">{selectedDateHeader.dayNum}</strong>
          </div>

          <div className="cbf-format-toggle" role="group" aria-label="Time format">
            <button
              type="button"
              className={cn('cbf-format-btn', timeFormat === '12h' && 'cbf-format-btn--active')}
              aria-pressed={timeFormat === '12h'}
              onClick={() => onChangeTimeFormat('12h')}
            >
              12h
            </button>
            <button
              type="button"
              className={cn('cbf-format-btn', timeFormat === '24h' && 'cbf-format-btn--active')}
              aria-pressed={timeFormat === '24h'}
              onClick={() => onChangeTimeFormat('24h')}
            >
              24h
            </button>
          </div>
        </div>

        {errorMessage ? (
          <div className="cbf-error-panel" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <p>{errorMessage}</p>
            <button type="button" className="cbf-retry-btn" onClick={handleRetryAvailability}>
              <RefreshCw size={13} aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : loading ? (
          <div className="cbf-slots-loading" aria-live="polite">
            <LoaderCircle size={18} className="spin" aria-hidden="true" />
            <span>Checking live availability…</span>
          </div>
        ) : activeSlots.length === 0 ? (
          <div className="cbf-empty-state">
            <Clock size={18} aria-hidden="true" />
            <p>No available times on {selectedDateHeader.full}.</p>
          </div>
        ) : (
          <div className="cbf-slots-list">
            {activeSlots.map((slot, index) => {
              const isSelected = selectedSlot?.startUtc === slot.startUtc;
              const isBusy = reservingSlotUtc === slot.startUtc;
              return (
                <motion.button
                  key={slot.startUtc}
                  type="button"
                  disabled={Boolean(reservingSlotUtc)}
                  className={cn('cbf-slot-btn', isSelected && 'cbf-slot-btn--selected')}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.24, delay: Math.min(index * 0.03, 0.24) }
                  }
                  onClick={() => void handleChooseSlot(slot)}
                >
                  <span className="cbf-slot-btn__dot" aria-hidden="true" />
                  <span>
                    {isBusy
                      ? 'Reserving…'
                      : formatSlotTime(slot.startUtc, host.timeZone, timeFormat)}
                  </span>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

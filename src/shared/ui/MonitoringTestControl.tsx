'use client';
import { useRef, useState } from 'react';
import { getMonitoringConfig } from '@/shared/config/monitoring';
export function MonitoringTestControl({
  getToken,
  disabled = false,
}: {
  getToken: () => Promise<string>;
  disabled?: boolean;
}) {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const config = getMonitoringConfig();
  if (!config) return null;
  async function send() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setMessage('');
    try {
      const token = await getToken();
      const response = await fetch('/api/content/monitoring-test', {
        method: 'POST',
        credentials: 'omit',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json();
      setMessage(
        response.ok &&
          result.accepted === true &&
          typeof result.eventId === 'string' &&
          /^[a-f0-9]{32}$/.test(result.eventId)
          ? `Sentry accepted test ${result.eventId}. Verify its readable stack, release, environment and alert email in Sentry before launch.`
          : 'The test was not accepted. Check monitoring settings and authorization, then retry.',
      );
    } catch {
      setMessage('The test could not complete. Check monitoring settings and retry.');
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <section className="project-editor" aria-label="Monitoring verification">
      <h2>Monitoring verification</h2>
      <p>
        This sends one critical test event to the configured monitoring project and may trigger its
        alert email.
      </p>
      <button type="button" disabled={disabled || pending} onClick={() => void send()}>
        Send controlled monitoring test
      </button>
      {message && <p role="status">{message}</p>}
    </section>
  );
}

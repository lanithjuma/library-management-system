import { useEffect, useState } from 'react';
import { getJson, postJson } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const EMPTY = { spaceId: '', date: '', startTime: '', endTime: '' };

// yyyy-mm-dd for the user's local "today" (toISOString alone would use UTC)
function todayLocal() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Local date + time inputs -> Date (interpreted in the user's time zone)
const toDate = (date, time) => new Date(`${date}T${time}`);

function validate({ spaceId, date, startTime, endTime }) {
  const errors = [];
  if (!spaceId) errors.push('Choose a space.');
  if (!date) errors.push('Pick a date.');
  else if (date < todayLocal()) errors.push('The date can’t be in the past.');
  if (!startTime) errors.push('Pick a start time.');
  if (!endTime) errors.push('Pick an end time.');
  if (startTime && endTime && endTime <= startTime) errors.push('End time must be after start time.');
  if (date && startTime && date >= todayLocal() && toDate(date, startTime) < new Date()) {
    errors.push('The start time has already passed.');
  }
  return errors;
}

export default function SpaceBookingPage() {
  const { token } = useAuth();
  const [spaces, setSpaces] = useState([]);
  const [spacesState, setSpacesState] = useState('loading'); // loading | ready | error
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getJson('/spaces', { signal: controller.signal })
      .then((data) => {
        setSpaces(data);
        setSpacesState('ready');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setSpacesState('error');
      });
    return () => controller.abort();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (found.length > 0) return;

    setSubmitting(true);
    try {
      const created = await postJson(
        '/bookings',
        {
          spaceId: Number(form.spaceId),
          startTime: toDate(form.date, form.startTime).toISOString(),
          endTime: toDate(form.date, form.endTime).toISOString(),
        },
        { token },
      );
      setBooking(created);
    } catch (err) {
      // e.g. 409 "Study Room A is already booked for part of that time"
      setErrors([err.message]);
    } finally {
      setSubmitting(false);
    }
  }

  function bookAnother() {
    setBooking(null);
    setForm(EMPTY);
    setErrors([]);
  }

  if (booking) {
    return (
      <section className="auth">
        <h1>Booking confirmed</h1>
        <div className="card confirm">
          <p><strong>{booking.space.name}</strong></p>
          <p className="muted">
            {new Date(booking.startTime).toLocaleDateString(undefined, { dateStyle: 'full' })}
            <br />
            {new Date(booking.startTime).toLocaleTimeString([], { timeStyle: 'short' })} –{' '}
            {new Date(booking.endTime).toLocaleTimeString([], { timeStyle: 'short' })}
          </p>
        </div>
        <button onClick={bookAnother}>Book another space</button>
      </section>
    );
  }

  return (
    <section className="auth">
      <h1>Book a space</h1>

      {spacesState === 'error' && (
        <p className="state error" role="alert">Couldn’t load the list of spaces. Try again later.</p>
      )}

      <form onSubmit={handleSubmit} className="form" noValidate>
        <label className="field">
          <span>Space</span>
          <select name="spaceId" value={form.spaceId} onChange={handleChange}
            disabled={spacesState !== 'ready'}>
            <option value="">
              {spacesState === 'loading' ? 'Loading spaces…' : 'Select a space…'}
            </option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.capacity} seats)</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Date</span>
          <input type="date" name="date" min={todayLocal()} value={form.date}
            onChange={handleChange} />
        </label>

        <div className="row">
          <label className="field">
            <span>Start time</span>
            <input type="time" name="startTime" step="900" value={form.startTime}
              onChange={handleChange} />
          </label>
          <label className="field">
            <span>End time</span>
            <input type="time" name="endTime" step="900" value={form.endTime}
              onChange={handleChange} />
          </label>
        </div>

        {errors.length > 0 && (
          <ul className="state error form-errors" role="alert">
            {errors.map((msg) => <li key={msg}>{msg}</li>)}
          </ul>
        )}

        <button type="submit" className="primary" disabled={submitting || spacesState !== 'ready'}>
          {submitting ? 'Booking…' : 'Book space'}
        </button>
      </form>
    </section>
  );
}

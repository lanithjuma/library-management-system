import { useState } from 'react';

const SPACES = [
  { id: 'study-room-a', name: 'Study Room A' },
  { id: 'study-room-b', name: 'Study Room B' },
  { id: 'group-discussion', name: 'Group Discussion Room' },
  { id: 'computer-lab', name: 'Computer Lab' },
  { id: 'quiet-hall', name: 'Quiet Reading Hall' },
  { id: 'meeting-room', name: 'Meeting Room' },
];

const EMPTY = { space: '', date: '', startTime: '', endTime: '' };

// yyyy-mm-dd for the user's local "today" (toISOString alone would use UTC)
function todayLocal() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function validate({ space, date, startTime, endTime }) {
  const errors = [];
  if (!space) errors.push('Choose a space.');
  if (!date) errors.push('Pick a date.');
  else if (date < todayLocal()) errors.push('The date can’t be in the past.');
  if (!startTime) errors.push('Pick a start time.');
  if (!endTime) errors.push('Pick an end time.');
  if (startTime && endTime && endTime <= startTime) errors.push('End time must be after start time.');
  return errors;
}

export default function SpaceBookingPage() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState([]);
  const [booking, setBooking] = useState(null);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (found.length > 0) return;

    // The API has no booking endpoint yet. When it does, POST `form` here
    // (with the JWT in an Authorization header) before showing the confirmation.
    setBooking({ ...form, spaceName: SPACES.find((s) => s.id === form.space).name });
  }

  function bookAnother() {
    setBooking(null);
    setForm(EMPTY);
  }

  if (booking) {
    return (
      <section className="auth">
        <h1>Booking details</h1>
        <div className="card confirm">
          <p><strong>{booking.spaceName}</strong></p>
          <p className="muted">
            {new Date(`${booking.date}T00:00`).toLocaleDateString(undefined, { dateStyle: 'full' })}
            <br />
            {booking.startTime} – {booking.endTime}
          </p>
        </div>
        <p className="muted small">
          This is a front-end preview: the request hasn’t been sent to the server yet.
        </p>
        <button onClick={bookAnother}>Book another space</button>
      </section>
    );
  }

  return (
    <section className="auth">
      <h1>Book a space</h1>
      <form onSubmit={handleSubmit} className="form" noValidate>
        <label className="field">
          <span>Space</span>
          <select name="space" value={form.space} onChange={handleChange}>
            <option value="">Select a space…</option>
            {SPACES.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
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

        <button type="submit" className="primary">Request booking</button>
      </form>
    </section>
  );
}

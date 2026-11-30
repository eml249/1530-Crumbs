import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useApiGet from '../../hooks/useApiGet';
import StatusMessage from '../../components/StatusMessage';
import API from '../../services/api';
import './BookRoom.css';

// <input type="datetime-local"> wants 'YYYY-MM-DDTHH:mm' in local time
function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function defaultStart() {
  const d = new Date();
  d.setMinutes(d.getMinutes() < 30 ? 30 : 60, 0, 0); // next half hour
  return d;
}

export default function BookRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { data: room, loading, error, reload } = useApiGet(`/rooms/${roomId}`); // needs the GET /rooms/:id route below

  const initial = useMemo(() => defaultStart(), []);
  const [start, setStart] = useState(toLocalInput(initial));
  const [end, setEnd] = useState(toLocalInput(new Date(initial.getTime() + 60 * 60 * 1000)));
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const startDate = new Date(start);
  const endDate = new Date(end);
  const timesValid = !Number.isNaN(startDate) && !Number.isNaN(endDate) && startDate < endDate;

  async function confirm() {
    setBusy(true);
    setFormError('');
    try {
      await API.post('/bookings', {
        roomId,
        start: startDate.toISOString(),
        end: endDate.toISOString(),
      });
      navigate('/my-bookings'); // ADJUST: your My Bookings path
    } catch (err) {
      setFormError(err.response?.data?.error || 'Could not book this room. Please try again.');
      reload(); // the room may have just been taken
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bkr">
      <h1>Confirm your booking</h1>
      <StatusMessage loading={loading && !room} error={error && !room} onRetry={reload} />

      {room && !room.available && (
        <div className="bkr-card">
          <p>Sorry, this room was just booked.</p>
          <Link to="/rooms">Back to study rooms</Link>
        </div>
      )}

      {room && room.available && (
        <div className="bkr-card">
          <h2>{room.roomName}</h2>
          <p>
            Room {room.roomNum}, {room.inBuilding}
            {room.address && <><br />{room.address}</>}
            <br />Seats {room.capacity}
          </p>

          <label>
            Start
            <input type="datetime-local" value={start} min={toLocalInput(new Date())}
                   onChange={(e) => setStart(e.target.value)} />
          </label>
          <label>
            End
            <input type="datetime-local" value={end} min={start}
                   onChange={(e) => setEnd(e.target.value)} />
          </label>

          {!timesValid && <p className="bkr-error">End time must be after the start time.</p>}
          {formError && <p className="bkr-error" role="alert">{formError}</p>}

          <div className="bkr-buttons">
            <button type="button" onClick={() => navigate('/rooms')} disabled={busy}>Cancel</button>
            <button type="button" className="bkr-primary" onClick={confirm} disabled={busy || !timesValid}>
              {busy ? 'Booking...' : 'Confirm booking'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
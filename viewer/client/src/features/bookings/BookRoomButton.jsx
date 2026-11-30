import { useNavigate } from 'react-router-dom';

// Signed-out users are bounced to /sign-in by <RequireAuth> on the /book/:roomId
// route, and sent back to the confirmation page after they sign in.
export default function BookRoomButton({ room }) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      className="book-btn"
      disabled={!room.available}
      onClick={() => navigate(`/book/${room._id}`)}
    >
      {room.available ? 'Book room' : 'Unavailable'}
    </button>
  );
}
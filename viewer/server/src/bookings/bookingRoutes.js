const express = require('express');
const { ObjectId } = require('mongodb');
const { createBooking, getUserBookingViews, cancelBooking, startExpirySweep } = require('./bookingService');

// Usage in your server entry file, next to your other API routers:
//
//   const createBookingRouter = require('./booking/bookingRoutes');
//   app.use('/api', createBookingRouter(db, requireAuth));
//
// Paths defined here: GET /bookings, POST /bookings, DELETE /bookings/:id, GET /rooms/:id
// so with the '/api' mount above the client reaches them as /api/bookings, /api/rooms/:id.
//
// findAccount (optional): (username) => full account from auth/mockUsers.js.
// Pass it if requireAuth only puts { username, name, email } on req.user, because
// buildMockBookings needs the account's `bookings` slots.
function createBookingRouter(db, requireAuth, { findAccount } = {}) {
  const router = express.Router();

  // The signed-in user's bookings (upcoming and past; the client splits them).
  router.get('/bookings', requireAuth, async (req, res) => {
    try {
      const account = (findAccount && findAccount(req.user.username)) || req.user;
      res.json(await getUserBookingViews(db, account));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Could not load bookings' });
    }
  });

  // Create a booking.
  router.post('/bookings', requireAuth, async (req, res) => {
    try {
      const { roomId, start, end } = req.body ?? {};
      const out = await createBooking(db, req.user.username, roomId, start, end);
      if (out.error) return res.status(out.error).json({ error: out.message });
      res.status(201).json(out.booking);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Could not create booking' });
    }
  });

  // Cancel a booking (real or demo).
  router.delete('/bookings/:id', requireAuth, async (req, res) => {
    try {
      const out = await cancelBooking(db, req.user.username, req.params.id);
      if (!out.ok) return res.status(404).json({ error: 'Booking not found' });
      res.status(204).end();
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Could not cancel booking' });
    }
  });

  // One room plus its building address, for the confirmation page.
  // If your existing rooms router already has GET /rooms/:id, delete this route
  // and make yours include `address`.
  router.get('/rooms/:id', async (req, res) => {
    try {
      if (!ObjectId.isValid(req.params.id)) return res.status(404).json({ error: 'Room not found' });
      const room = await db.collection('rooms').findOne({ _id: new ObjectId(req.params.id) });
      if (!room) return res.status(404).json({ error: 'Room not found' });
      const building = await db.collection('buildings').findOne({ buildName: room.inBuilding });
      res.json({ ...room, address: building?.address ?? null });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Could not load room' });
    }
  });

  // Frees rooms whose bookings have ended.
  startExpirySweep(db);

  return router;
}

module.exports = createBookingRouter;

const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Building = require('../models/Building');
const Room = require('../models/Room');
const { conn, WriteRoom, WriteBooking } = require('../config/writeDb');
const { requireAuth } = require('../auth/session');
const { findMockAccount } = require('../auth/provider');
const { buildMockBookings } = require('../bookings/mockBookings');
const { toBookingViews } = require('../bookings/bookingViews');

const router = express.Router();

// Demo bookings are rebuilt on every request, so a cancelled one is remembered here.
// Reads use the read-only connection (so listing bookings never depends on the write
// connection); only the write in DELETE uses the write connection.
const readCancellations = () => mongoose.connection.collection('mockCancellations');
const writeCancellations = () => conn.collection('mockCancellations');

// GET /api/bookings -> the signed-in student's bookings, soonest first, each with
// its room and building (shape documented in bookings/bookingViews.js).
// Only ever returns the bookings of the student in the session cookie.
router.get('/bookings', requireAuth, async (req, res) => {
  try {
    const { username } = req.user;
    const [stored, rooms, buildings] = await Promise.all([
      Booking.find({ user: username, status: { $ne: 'cancelled' } }).lean(),
      Room.find().lean(),
      Building.find().lean(),
    ]);

    const account = findMockAccount(username);
    let mock = account ? buildMockBookings(account, rooms, new Set(buildings.map((b) => b.buildName))) : [];

    // Drop demo bookings the student has cancelled.
    if (mock.length > 0) {
      const cancelled = await readCancellations()
        .find({ _id: { $in: mock.map((b) => b._id) } })
        .toArray();
      const cancelledIds = new Set(cancelled.map((d) => d._id));
      mock = mock.filter((b) => !cancelledIds.has(b._id));
    }

    res.json(toBookingViews([...stored, ...mock], rooms, buildings));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// POST /api/bookings  { roomId, start, end } -> creates a booking and marks the room unavailable.
router.post('/bookings', requireAuth, async (req, res) => {
  const { roomId, start: startRaw, end: endRaw } = req.body ?? {};
  const start = new Date(startRaw);
  const end = new Date(endRaw);

  if (!mongoose.isValidObjectId(roomId) || Number.isNaN(start) || Number.isNaN(end) || !(start < end) || end <= new Date()) {
    return res.status(400).json({ error: 'Invalid room or time range' });
  }

  try {
    // Atomic: only one request can flip available true -> false.
    const room = await WriteRoom.findOneAndUpdate({ _id: roomId, available: true }, { $set: { available: false } });
    if (!room) return res.status(409).json({ error: 'Room is no longer available' });

    try {
      const booking = await WriteBooking.create({
        user: req.user.username,
        room: room._id,
        start,
        end,
        status: 'active',
        dataSource: 'user',
      });
      return res.status(201).json(booking);
    } catch (err) {
      // Roll back so the room isn't stuck as unavailable.
      await WriteRoom.updateOne({ _id: room._id }, { $set: { available: true } });
      throw err;
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not create booking' });
  }
});

// DELETE /api/bookings/:id -> cancels one of the signed-in student's bookings (real or demo).
router.delete('/bookings/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { username } = req.user;

  try {
    if (id.startsWith('mock-')) {
      if (!id.startsWith(`mock-${username}-`)) return res.status(404).json({ error: 'Booking not found' });
      await writeCancellations().updateOne({ _id: id }, { $set: { at: new Date() } }, { upsert: true });
      return res.status(204).end();
    }

    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'Booking not found' });
    const booking = await WriteBooking.findOneAndUpdate(
      { _id: id, user: username, status: 'active' },
      { $set: { status: 'cancelled' } }
    );
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    await WriteRoom.updateOne({ _id: booking.room }, { $set: { available: true } });
    res.status(204).end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not cancel booking' });
  }
});

// GET /api/rooms/:id -> one room plus its building's address, for the confirmation page.
router.get('/rooms/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Room not found' });
    const room = await Room.findById(req.params.id).lean();
    if (!room) return res.status(404).json({ error: 'Room not found' });
    const building = await Building.findOne({ buildName: room.inBuilding }).lean();
    res.json({ ...room, address: building?.address ?? null });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch room' });
  }
});

// Finished bookings become 'completed' and free their rooms (checked every minute).
async function expireBookings() {
  const due = await Booking.find({ status: 'active', end: { $lte: new Date() } }).lean();
  for (const b of due) {
    await WriteBooking.updateOne({ _id: b._id }, { $set: { status: 'completed' } });
    await WriteRoom.updateOne({ _id: b.room }, { $set: { available: true } });
  }
}
setInterval(() => expireBookings().catch((err) => console.error('expireBookings failed:', err)), 60 * 1000).unref();

module.exports = router;
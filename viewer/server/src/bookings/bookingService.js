const { ObjectId } = require('mongodb');
const { buildMockBookings } = require('./mockBookings');
const { toBookingViews } = require('./bookingViews');

// Driver v5 returns { value } from findOneAndUpdate, v6 returns the document itself.
const unwrap = (result) => (result && 'value' in result ? result.value : result);

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------
// Stored shape (matches what toBookingViews reads):
//   { user, room: ObjectId, start, end, status, dataSource: 'user', createdAt }
async function createBooking(db, username, roomId, startRaw, endRaw) {
  const start = new Date(startRaw);
  const end = new Date(endRaw);
  if (!ObjectId.isValid(roomId) || Number.isNaN(start) || Number.isNaN(end) || !(start < end) || end <= new Date()) {
    return { error: 400, message: 'Invalid room or time range' };
  }
  const _id = new ObjectId(roomId);

  // Atomic: only one request can flip available true -> false.
  const room = unwrap(
    await db.collection('rooms').findOneAndUpdate(
      { _id, available: true },
      { $set: { available: false } },
      { returnDocument: 'before' }
    )
  );
  if (!room) return { error: 409, message: 'Room is no longer available' };

  try {
    const booking = {
      user: username,
      room: _id,
      start,
      end,
      status: 'active',
      dataSource: 'user',
      createdAt: new Date(),
    };
    const { insertedId } = await db.collection('bookings').insertOne(booking);
    return { booking: { ...booking, _id: insertedId } };
  } catch (err) {
    // Roll back so the room isn't stuck as occupied.
    await db.collection('rooms').updateOne({ _id }, { $set: { available: true } });
    return { error: 500, message: 'Could not create booking' };
  }
}

// ---------------------------------------------------------------------------
// List (what GET /bookings returns)
// ---------------------------------------------------------------------------
async function getUserBookingViews(db, account) {
  const now = new Date();
  const [rooms, buildings] = await Promise.all([
    db.collection('rooms').find().toArray(),
    db.collection('buildings').find().toArray(),
  ]);
  const buildingNames = new Set(buildings.map((b) => b.buildName));

  // Active and completed: the client splits upcoming/past itself using hasEnded().
  // Cancelled bookings stay hidden.
  const stored = await db
    .collection('bookings')
    .find({ user: account.username, status: { $in: ['active', 'completed'] } })
    .toArray();

  // Demo bookings, minus any the user has cancelled.
  const allMock = buildMockBookings(account, rooms, buildingNames, now);
  let mock = allMock;
  if (allMock.length > 0) {
    const cancelled = await db
      .collection('mockCancellations')
      .find({ _id: { $in: allMock.map((b) => b._id) } })
      .toArray();
    const cancelledIds = new Set(cancelled.map((d) => d._id));
    mock = allMock.filter((b) => !cancelledIds.has(b._id));
  }

  // toBookingViews sorts soonest first.
  return toBookingViews([...stored, ...mock], rooms, buildings);
}

// ---------------------------------------------------------------------------
// Cancel
// ---------------------------------------------------------------------------
async function cancelBooking(db, username, bookingId) {
  // Demo bookings are rebuilt on every request, so remember the cancellation instead.
  if (bookingId.startsWith('mock-')) {
    if (!bookingId.startsWith(`mock-${username}-`)) return { error: 404 }; // not this user's
    await db
      .collection('mockCancellations')
      .updateOne({ _id: bookingId }, { $set: { at: new Date() } }, { upsert: true });
    return { ok: true };
  }

  if (!ObjectId.isValid(bookingId)) return { error: 404 };
  const booking = unwrap(
    await db.collection('bookings').findOneAndUpdate(
      { _id: new ObjectId(bookingId), user: username, status: 'active' },
      { $set: { status: 'cancelled' } },
      { returnDocument: 'before' }
    )
  );
  if (!booking) return { error: 404 };

  await db.collection('rooms').updateOne({ _id: booking.room }, { $set: { available: true } });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Expiry: finished bookings become 'completed' and free their rooms.
// ---------------------------------------------------------------------------
async function expireBookings(db) {
  const due = await db
    .collection('bookings')
    .find({ status: 'active', end: { $lte: new Date() } })
    .toArray();
  for (const b of due) {
    await db.collection('bookings').updateOne({ _id: b._id }, { $set: { status: 'completed' } });
    await db.collection('rooms').updateOne({ _id: b.room }, { $set: { available: true } });
  }
}

function startExpirySweep(db, everyMs = 60 * 1000) {
  const run = () => expireBookings(db).catch((err) => console.error('expireBookings failed:', err));
  run();
  return setInterval(run, everyMs);
}

module.exports = { createBooking, getUserBookingViews, cancelBooking, expireBookings, startExpirySweep };

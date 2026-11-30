const express = require('express');
const cors = require('cors');
const buildingsRouter = require('./routes/buildings');
const assignmentsRouter = require('./routes/assignments');
const roomsRouter = require('./routes/rooms');
const authRouter = require('./routes/auth');
const bookingsRouter = require('./routes/bookings');

const app = express();
app.use(cors());

// Lets POST /api/bookings read its JSON body ({ roomId, start, end }).
app.use(express.json());

// Almost everything here is a read. The only writes allowed are signing in/out
// (sets or clears a cookie) and creating or cancelling a booking.
const ALLOWED_NON_READS = new Set([
  'POST /api/auth/login',
  'POST /api/auth/logout',
  'POST /api/bookings',
]);
const isBookingCancel = (req) => req.method === 'DELETE' && /^\/api\/bookings\/[^/]+$/.test(req.path);

app.use((req, res, next) => {
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    !ALLOWED_NON_READS.has(`${req.method} ${req.path}`) &&
    !isBookingCancel(req)
  ) {
    return res.status(405).set('Allow', 'GET, HEAD, OPTIONS').json({ error: 'Only reads and bookings are allowed' });
  }
  next();
});

// Bookings first: it answers GET /api/rooms/:id (confirmation page) before the
// rooms router below can. It only handles /bookings and /rooms/:id, so the
// rooms list at /api/rooms still falls through to roomsRouter.
app.use('/api', bookingsRouter);

app.use('/api/rooms', roomsRouter);

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRouter);
app.use('/api', buildingsRouter);
app.use('/api', roomsRouter);
app.use('/api', assignmentsRouter);

module.exports = app;

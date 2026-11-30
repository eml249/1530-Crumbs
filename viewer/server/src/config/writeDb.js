// A second, write-capable connection used ONLY by routes/bookings.js to create and
// cancel bookings. Everything else in the viewer keeps using the read-only
// connection from config/db.js.
//
// .env needs:  WRITE_MONGODB_URI=mongodb+srv://<writeUser>:<password>@<cluster>/test?...
// (same database name as READ_MONGODB_URI; the user needs readWrite on it)
const mongoose = require('mongoose');

if (!process.env.WRITE_MONGODB_URI) {
  console.warn('WRITE_MONGODB_URI is not set: creating and cancelling bookings will fail.');
}

const conn = mongoose.createConnection(process.env.WRITE_MONGODB_URI || 'mongodb://127.0.0.1:1/unset', {
  serverSelectionTimeoutMS: 5000,
});
conn.on('connected', () => console.log('MongoDB write connection ready (bookings only).'));
conn.on('error', (err) => console.error('MongoDB write connection error:', err.message));

// Same schemas (and collections) as the read-only models, bound to the write connection.
const WriteRoom = conn.model('Room', require('../models/Room').schema);
const WriteBooking = conn.model('Booking', require('../models/Booking').schema);

module.exports = { conn, WriteRoom, WriteBooking };

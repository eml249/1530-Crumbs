import BuildingBrowser from './features/buildings/BuildingBrowser';
import RoomBrowser from './features/rooms/RoomBrowser';
import BuildingRooms from './features/assignments/BuildingRooms';
import MyBookings from './features/bookings/MyBookings';
import BookRoom from './features/bookings/BookRoom';
import SignInPage from './features/auth/SignInPage';
import RequireAuth from './features/auth/RequireAuth';

// Page registry: the router (main.jsx) and the nav bar both read this list.
// To add a page for a new feature, add one entry here. Wrap the element in
// <RequireAuth> to make the page sign-in only; `hideInNav: true` leaves it out of the nav bar.
export const pages = [
  { path: '/', label: 'Buildings', element: <BuildingBrowser /> },
  { path: '/rooms', label: 'Rooms', element: <RoomBrowser /> },
  { path: '/by-building', label: 'Rooms by Building', element: <BuildingRooms /> },
  {
    path: '/bookings',
    label: 'My Bookings',
    element: (
      <RequireAuth>
        <MyBookings />
      </RequireAuth>
    ),
  },
  {
    path: '/book/:roomId',
    label: 'Book room',
    hideInNav: true, // reached from the Book room button, not the nav bar
    element: (
      <RequireAuth>
        <BookRoom />
      </RequireAuth>
    ),
  },
  { path: '/sign-in', label: 'Sign in', element: <SignInPage />, hideInNav: true },
];
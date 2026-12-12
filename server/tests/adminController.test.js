import test from 'node:test';
import assert from 'node:assert/strict';
import Booking from '../models/Booking.js';
import Show from '../models/Show.js';
import { getDashBoardData, getAllShows, getAllBookings } from '../controllers/adminController.js';

test('admin views skip stale references without reducing historical paid totals', async (t) => {
  const valid = { _id: 'one', movie: { title: 'Sample' } };
  const stale = { _id: 'two', movie: null };
  const rows = [valid, stale];
  const bookings = [{ show: valid, user: null }, { show: stale }, { show: null }];
  t.mock.method(Show, 'find', () => ({
    select: async () => rows,
    populate: () => Object.assign(Promise.resolve(rows), { sort: async () => rows }),
  }));
  t.mock.method(Booking, 'distinct', async () => ['customer']);
  t.mock.method(Booking, 'find', (filter) => filter.isPaid
    ? [{ amount: 10 }, { amount: 15 }]
    : { populate() { return this; }, sort: async () => bookings });
  const req = { user: { _id: 'admin' } };
  const res = { json(data) { this.data = data; } };
  await getDashBoardData(req, res);
  assert.deepEqual(res.data.dashBoardData.activeShows, [valid]);
  assert.equal(res.data.dashBoardData.totalRevenue, 25);
  assert.equal(res.data.dashBoardData.totalBookings, 2);
  await getAllShows(req, res);
  assert.deepEqual(res.data.shows, [valid]);
  await getAllBookings(req, res);
  assert.deepEqual(res.data.bookings, [bookings[0]]);
});

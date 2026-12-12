import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSlots, cityName, conflict, mapsLink } from '../utils/theatres.js';
const date = '2035-01-01';
const plan = (time) => buildSlots([{ date, time }], 120, 0);
test('city canonicalisation and optional Google Maps links', () => {
  assert.equal(cityName('  NEW  delhi '), 'New Delhi');
  assert.equal(mapsLink(''), '');
  assert.equal(mapsLink('https://maps.app.goo.gl/example'), 'https://maps.app.goo.gl/example');
  assert.throws(() => mapsLink('https://maps.google.com.example.org/'));
});
test('reject invalid, past, duplicate and overlapping times across midnight', () => {
  for (const value of ['25:00', ['10:00', '10:00'], ['11:59', '10:00'], []])
    assert.throws(() => plan(value));
  assert.throws(() => buildSlots([{ date: '2035-02-30', time: '18:00' }], 120, 0));
  assert.throws(() => buildSlots([{ date, time: '18:00' }], 120, Date.UTC(2040, 0)));
  assert.throws(() =>
    buildSlots(
      [
        { date, time: '23:00' },
        { date: '2035-01-02', time: '00:59' },
      ],
      120,
      0,
    ),
  );
});
test('back-to-back shows are allowed and use strict interval checks', () => {
  const [a, b] = plan(['12:00', '10:00']);
  assert.equal(+a.endTime, +b.showDateTime);
  assert.deepEqual(conflict(a), {
    showDateTime: { $lt: a.endTime },
    endTime: { $gt: a.showDateTime },
  });
});

import mongoose from 'mongoose';
import Theatre from '../models/Theatre.js';
import Show from '../models/Show.js';
import Movie from '../models/Movie.js';
import { addShow } from '../controllers/showController.js';

test('schedule checks ownership, approval and screen before using a shared movie', async (t) => {
  const id = () => new mongoose.Types.ObjectId().toString();
  const theatreId = id(),
    movieId = id(),
    user = id();
  const request = {
    user: { _id: user },
    body: {
      theatreId,
      movieId,
      screen: 2,
      showPrice: 15,
      showsInput: [{ date: '2099-01-01', time: '15:00' }],
    },
  };
  const res = {
    status() {
      return this;
    },
    json(response) {
      this.body = response;
    },
  };
  const session = {};
  t.mock.method(mongoose.connection, 'transaction', (fn) => fn(session));
  let allowed = false,
    conflicting = false;
  t.mock.method(Theatre, 'findOneAndUpdate', async (filter, change, options) => {
    assert.deepEqual(filter, {
      _id: theatreId,
      createdBy: user,
      status: 'approved',
      isActive: true,
      screenCount: { $gte: 2 },
    });
    assert.equal(options.session, session);
    return allowed ? { name: 'Central', address: 'Road 1', city: 'Hyderabad' } : null;
  });
  t.mock.method(Movie, 'findOne', (filter) => {
    assert.deepEqual(filter, { _id: movieId, status: 'Now Playing' });
    return { session: async () => ({ runtime: 120 }) };
  });
  t.mock.method(Show, 'exists', (filter) => {
    assert.equal(filter.screen, 2);
    assert.equal(filter.theatre, theatreId);
    return { session: async () => conflicting };
  });
  const write = t.mock.method(Show, 'insertMany', async (rows) => {
    assert.equal(rows[0].venue, 'Central · Road 1 · Hyderabad · Screen 2');
    assert.equal(rows[0].showPrice, 15);
  });
  await addShow(request, res);
  assert.equal(res.body.success, false);
  allowed = true;
  conflicting = true;
  await addShow(request, res);
  assert.equal(res.body.success, false);
  assert.equal(write.mock.callCount(), 0);
  conflicting = false;
  await addShow(request, res);
  assert.equal(res.body.success, true);
  assert.equal(write.mock.callCount(), 1);
});

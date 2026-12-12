// Run separately with mongodb-memory-server installed locally. No production connection.
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Movie from '../models/Movie.js';
import Show from '../models/Show.js';
import Theatre from '../models/Theatre.js';
import theatres from '../routes/theatres.js';
import shows from '../routes/showRoute.js';
import { randomUUID } from 'node:crypto';

const db = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
process.env.JWT_SECRET = randomUUID();
const app = express();
app.use(express.json());
app.use('/t', theatres);
app.use('/s', shows);
const server = app.listen(0, '127.0.0.1');
try {
  await mongoose.connect(db.getUri());
  await Promise.all([User.init(), Movie.init(), Show.init(), Theatre.init()]);
  const [admin, owner, other] = await User.create(
    ['admin', 'owner', 'admin'].map((role, i) => ({
      name: role,
      email: i + '@example.org',
      role,
      password: 'test',
    })),
  );
  const movie = await Movie.create({
    createdBy: other._id,
    title: 'Shared',
    release_date: '2020-01-01',
    runtime: 120,
    overview: 'Test',
    poster_path: 'test',
    backdrop_path: 'test',
    vote_average: 8,
    status: 'Now Playing',
  });
  const api = async (path, body, user = admin, method = body ? 'POST' : 'GET') => {
    const r = await fetch('http://127.0.0.1:' + server.address().port + path, {
      method,
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + jwt.sign({ id: user.id }, process.env.JWT_SECRET),
      },
      body: JSON.stringify(body),
    });
    const result = await r.json();
    if (r.status >= 500) throw Error(result.message);
    return result;
  };
  const details = { name: 'Cinema', city: 'HYDERABAD', address: 'Road 1', pincode: '500001' };
  const { theatre } = await api('/t', details);
  assert.equal(theatre.status, 'pending');
  const base = '/t/' + theatre._id;
  const change = (path, data, user) => api(base + path, data, user, 'PATCH');
  const schedule = (screen, time, user) =>
    api(
      '/s/add',
      {
        movieId: movie.id,
        theatreId: theatre._id,
        screen,
        showPrice: 5,
        showsInput: [{ date: '2099-10-11', time }],
      },
      user,
    );
  assert.equal((await api(base + '/screens', {})).success, false);
  assert.equal((await change('/review', { status: 'approved' }, admin)).success, false);
  assert.equal((await change('/review', { status: 'approved' }, owner)).success, true);
  assert.equal((await api(base + '/screens', {}, other)).success, false);
  assert.equal((await api(base + '/screens', {})).theatre.screenCount, 1);
  assert.equal((await api(base + '/screens', {})).theatre.screenCount, 2);
  assert.equal((await schedule(1, '09:00', other)).success, false);
  assert.equal((await schedule(3, '09:00')).success, false);
  assert.equal((await schedule(1, ['09:00', '10:00'])).success, false);
  const race = await Promise.all([schedule(1, '09:00'), schedule(1, '09:00')]);
  assert.equal(race.filter((r) => r.success).length, 1);
  assert.equal((await schedule(2, '09:00')).success, true);
  assert.equal((await schedule(1, '11:00')).success, true);
  assert.equal((await api('/s/all?city=hyderabad')).shows.length, 1);
  assert.equal((await api('/s/all?city=Delhi')).shows.length, 0);
  assert.equal((await api('/t?schedule=1')).theatres[0].movies.length, 1);
  assert.equal(
    (await api('/s/' + movie.id + '?theatre=' + theatre._id)).dateTime['2099-10-11'].length,
    3,
  );
  assert.equal((await change('/active', { isActive: false }, admin)).success, true);
  assert.equal((await schedule(1, '17:00')).success, false);
  assert.equal((await api('/s/all')).shows.length, 0);
  assert.equal(await Show.countDocuments(), 3);
  console.log('Theatre integration checks passed');
} finally {
  server.close();
  await mongoose.disconnect();
  await db.stop();
}

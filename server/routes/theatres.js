import Show from '../models/Show.js';
import { Router } from 'express';
import Theatre from '../models/Theatre.js';
import { protectAdmin, protectOwner } from '../middleware/auth.js';
import {
  active,
  check,
  clean,
  cityName,
  publicFilter,
  mapsLink,
  failure,
} from '../utils/theatres.js';

const router = Router();
const handle = (fn) => async (req, res) => {
  try {
    res.json({ success: true, ...(await fn(req)) });
  } catch (error) {
    failure(res, error);
  }
};
router.get(
  '/cities',
  handle(async () => ({ cities: (await Theatre.distinct('city', active)).sort() })),
);
router.get(
  '/',
  handle(async (req) => {
    const theatres = await Theatre.find(publicFilter(req.query.city))
      .select('name city address pincode mapsUrl screenCount')
      .sort({ city: 1, name: 1 })
      .lean();
    if (req.query.schedule === '1') {
      const shows = await Show.find({
        theatre: { $in: theatres.map((t) => t._id) },
        showDateTime: { $gt: new Date() },
      })
        .select('theatre movie')
        .populate('movie', 'title')
        .lean();
      const byVenue = new Map(theatres.map((t) => [String(t._id), new Map()]));
      for (const s of shows)
        if (s.movie) byVenue.get(String(s.theatre)).set(String(s.movie._id), s.movie);
      for (const t of theatres) t.movies = [...byVenue.get(String(t._id)).values()];
    }
    return { theatres };
  }),
);
router.get(
  '/mine',
  protectAdmin,
  handle(async (req) => ({
    theatres: await Theatre.find({ createdBy: req.user._id }).sort({ createdAt: -1 }),
  })),
);
router.get(
  '/requests',
  protectOwner,
  handle(async () => ({
    theatres: await Theatre.find({ status: 'pending', isActive: true })
      .populate('createdBy', 'name email')
      .sort({ createdAt: 1 }),
  })),
);
router.post(
  '/',
  protectAdmin,
  handle(async (req) => {
    const { name, city, address, pincode, mapsUrl } = req.body;
    check(
      [name, city, address, pincode].every((v) => clean(v) && clean(v).length <= 200),
      'Complete the theatre details',
    );
    const owner = req.user.role === 'owner';
    const theatre = await Theatre.create({
      name: clean(name),
      city: cityName(city),
      address: clean(address),
      pincode: clean(pincode),
      mapsUrl: mapsLink(mapsUrl),
      createdBy: req.user._id,
      ...(owner ? { status: 'approved', reviewedBy: req.user._id } : {}),
    });
    return { theatre };
  }),
);
router.patch(
  '/:id/review',
  protectOwner,
  handle(async (req) => {
    const { status } = req.body;
    check(['approved', 'rejected'].includes(status), 'Invalid decision');
    const theatre = await Theatre.findOneAndUpdate(
      { _id: req.params.id, status: 'pending', isActive: true },
      { status, reviewedBy: req.user._id },
      { new: true },
    );
    check(theatre, 'Request is no longer pending');
    return { theatre };
  }),
);
router.post(
  '/:id/screens',
  protectAdmin,
  handle(async (req) => {
    const theatre = await Theatre.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id, ...active },
      { $inc: { screenCount: 1 } },
      { new: true },
    );
    check(theatre, 'An approved active theatre under your account is required');
    return { theatre };
  }),
);
router.patch(
  '/:id/active',
  protectAdmin,
  handle(async (req) => {
    check(typeof req.body.isActive === 'boolean', 'Invalid status');
    const theatre = await Theatre.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id, status: 'approved' },
      { isActive: req.body.isActive },
      { new: true },
    );
    check(theatre, 'Approved theatre not found');
    return { theatre };
  }),
);
export default router;

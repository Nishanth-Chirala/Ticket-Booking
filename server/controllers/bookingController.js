import Theatre from '../models/Theatre.js';
import { active } from '../utils/theatres.js';
import { inngest } from '../inngest/index.js';
import Booking from '../models/Booking.js';
import Show from '../models/Show.js';
import stripe from 'stripe';
import mongoose from 'mongoose';

export const createBooking = async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const { showId, selectedSeats } = req.body;
    const { origin } = req.headers;

    console.log('Received showId:', showId, 'Type:', typeof showId);

    // Validate if showId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(showId)) {
      console.log('Invalid ObjectId received:', showId);
      return res.json({
        success: false,
        message: 'Invalid show ID format',
      });
    }

    if (
      !Array.isArray(selectedSeats) ||
      !selectedSeats.length ||
      selectedSeats.length > 5 ||
      new Set(selectedSeats).size !== selectedSeats.length ||
      selectedSeats.some((s) => typeof s !== 'string' || !/^[A-J][1-9]$/.test(s))
    )
      return res.json({ success: false, message: 'Select up to five valid seats' });
    const showData = await Show.findById(showId).populate('movie');
    if (
      !showData?.movie ||
      showData.showDateTime <= new Date() ||
      (showData.theatre && !(await Theatre.exists({ _id: showData.theatre, ...active })))
    )
      return res.json({ success: false, message: 'This show is unavailable' });
    const paths = selectedSeats.map((s) => 'occupiedSeats.' + s);
    const reserved = await Show.updateOne(
      {
        _id: showId,
        showDateTime: { $gt: new Date() },
        ...Object.fromEntries(paths.map((p) => [p, { $exists: false }])),
      },
      { $set: Object.fromEntries(paths.map((p) => [p, userId])) },
    );
    if (!reserved.modifiedCount)
      return res.json({ success: false, message: 'Seats unavailable. Please choose again.' });
    const booking = await Booking.create({
      user: userId,
      show: showId,
      amount: showData.showPrice * selectedSeats.length,
      bookedSeats: selectedSeats,
    });

    const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);

    const line_items = [
      {
        price_data: {
          currency: 'usd',
          product_data: {
            name: showData.movie.title,
            ...(showData.venue ? { description: showData.venue } : {}),
          },
          unit_amount: Math.floor(booking.amount * 100),
        },
        quantity: 1,
      },
    ];

    const session = await stripeInstance.checkout.sessions.create({
      success_url: `${origin}/loading/my-bookings`,
      cancel_url: `${origin}/my-bookings`,
      line_items: line_items,
      mode: 'payment',
      metadata: {
        bookingId: booking._id.toString(),
      },
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    });

    booking.paymentLink = session.url;
    await booking.save();

    await inngest.send({
      name: 'app/checkpayment',
      data: {
        bookingId: booking._id.toString(),
      },
    });

    res.json({ success: true, url: session.url });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const getOccupiedSeats = async (req, res) => {
  try {
    const { showId } = req.params;

    console.log('getOccupiedSeats - Received showId:', showId, 'Type:', typeof showId);

    // Validate if showId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(showId)) {
      console.log('getOccupiedSeats - Invalid ObjectId received:', showId);
      return res.json({ success: false, message: 'Invalid show ID format' });
    }

    const showData = await Show.findById(showId);
    if (!showData) {
      return res.json({ success: false, message: 'Show not found' });
    }
    const occupiedSeats = Object.keys(showData.occupiedSeats || {});

    res.json({ success: true, occupiedSeats });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

const express = require('express');
const Booking = require('../models/Booking');
const Flight = require('../models/Flight');
const { auth, adminAuth } = require('../middleware/auth');
const { check, validationResult } = require('express-validator');

const router = express.Router();

// Create booking
router.post('/', [auth], [
  check('flight', 'Flight ID is required').not().isEmpty(),
  check('passengerName', 'Passenger name is required').not().isEmpty(),
  check('contact', 'Contact is required').not().isEmpty(),
  check('email', 'Valid email is required').isEmail(),
  check('totalPassengers', 'Number of passengers is required').isInt({ min: 1 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const flight = await Flight.findById(req.body.flight);
    if (!flight) {
      return res.status(404).json({ message: 'Flight not found' });
    }

    if (flight.availableSeats < req.body.totalPassengers) {
      return res.status(400).json({ message: 'Not enough seats available' });
    }

    const bookingData = {
      ...req.body,
      passenger: req.user.id,
      flightNumber: flight.flightNumber,
      journeyDate: flight.journeyDateTime,
      from: flight.from,
      to: flight.to,
      totalAmount: flight.price * req.body.totalPassengers
    };

    const booking = new Booking(bookingData);
    await booking.save();

    // Update available seats
    flight.availableSeats -= req.body.totalPassengers;
    await flight.save();

    await booking.populate('flight');
    res.status(201).json(booking);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user bookings
router.get('/my-bookings', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ passenger: req.user.id })
      .populate('flight')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all bookings (Admin only)
router.get('/', [auth, adminAuth], async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('flight')
      .populate('passenger', 'name email')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update booking status (Admin only)
router.patch('/:id/status', [auth, adminAuth], [
  check('status', 'Valid status is required').isIn(['pending', 'approved', 'rejected'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    ).populate('flight').populate('passenger', 'name email');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.json(booking);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
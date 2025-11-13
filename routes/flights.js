const express = require('express');
const Flight = require('../models/Flight');
const { auth, adminAuth } = require('../middleware/auth');
const { check, validationResult } = require('express-validator');

const router = express.Router();

// Get all flights (with filtering)
router.get('/', async (req, res) => {
  try {
    const { from, to, journeyDate } = req.query;
    let filter = {};

    if (from) filter.from = new RegExp(from, 'i');
    if (to) filter.to = new RegExp(to, 'i');
    if (journeyDate) {
      const startDate = new Date(journeyDate);
      const endDate = new Date(journeyDate);
      endDate.setDate(endDate.getDate() + 1);
      filter.journeyDateTime = { $gte: startDate, $lt: endDate };
    }

    const flights = await Flight.find(filter).sort({ journeyDateTime: 1 });
    res.json(flights);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single flight
router.get('/:id', async (req, res) => {
  try {
    const flight = await Flight.findById(req.params.id);
    if (!flight) {
      return res.status(404).json({ message: 'Flight not found' });
    }
    res.json(flight);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create flight (Admin only)
router.post('/', [auth, adminAuth], [
  check('flightNumber', 'Flight number is required').not().isEmpty(),
  check('flightName', 'Flight name is required').not().isEmpty(),
  check('from', 'Source is required').not().isEmpty(),
  check('to', 'Destination is required').not().isEmpty(),
  check('journeyDateTime', 'Journey date and time is required').isISO8601(),
  check('price', 'Price is required').isNumeric()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const flight = new Flight(req.body);
    await flight.save();
    res.status(201).json(flight);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update flight (Admin only)
router.put('/:id', [auth, adminAuth], async (req, res) => {
  try {
    const flight = await Flight.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!flight) {
      return res.status(404).json({ message: 'Flight not found' });
    }
    res.json(flight);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete flight (Admin only)
router.delete('/:id', [auth, adminAuth], async (req, res) => {
  try {
    const flight = await Flight.findByIdAndDelete(req.params.id);
    if (!flight) {
      return res.status(404).json({ message: 'Flight not found' });
    }
    res.json({ message: 'Flight deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
'use strict';

// This file sets up an Express server with Passport.js for authentication,
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const session = require('express-session');

const passport = require('passport');
const base32 = require('thirty-two');
const LocalStrategy = require('passport-local');
const TotpStrategy = require('passport-totp').Strategy;

// init express
const app = new express();
const port = 3001;

const daoReservation = require('./dao/reservation_dao');
const daoSeat = require('./dao/seat_dao');
const daoUser = require('./dao/user_dao');

const { validationResult, body } = require('express-validator');


// Middleware setup
app.use(morgan('dev'));
app.use(express.json());

// Enable CORS for the frontend communication
const corsOptions = {
  origin: 'http://localhost:5173',
  credentials: true,
};
app.use(cors(corsOptions));

///----------------------------------------------------------------------------
// Session management
app.use(session({
  secret: "secret",
  resave: false,
  saveUninitialized: false,
}));
app.use(passport.authenticate('session'));

//----------------------------------------------------------------------------
// Initialize Passport.js for authentication
// The local strategy is used for username/password authentication
passport.use(new LocalStrategy(
  function(username, password, done) {
    daoUser.getUser(username, password)
      .then(user => {
        if (!user) return done(null, false, { message: 'Incorrect username or password.' });
        return done(null, user);
      })
      .catch(err => done(err));
  }
));

//----------------------------------------------------------------------------
// The TOTP strategy is used for two-factor authentication (2FA)
passport.use(new TotpStrategy(
  function(user, done) {
    // Only enable TOTP if user has totp_secret
    if (!user.totp_secret) return done(null, null);
    return done(null, base32.decode(user.totp_secret), 30);
  }
));

//----------------------------------------------------------------------------
// Serialize and deserialize user instances to support sessions
// The serialization is used to store user ID in the session
passport.serializeUser((user, done) => {
  done(null, user.id);
});
passport.deserializeUser((id, done) => {
  daoUser.getUserById(id)
    .then(user => done(null, user))
    .catch(err => done(err, null));
});

//----------------------------------------------------------------------------
// middleware to check if user is authenticated
function isLoggedIn(req, res, next) {
  if (req.isAuthenticated()) return next();
  return res.status(401).json({ error: 'Not authenticated' });
}

//----------------------------------------------------------------------------
// Helper to send user info to client, including isTotp
function clientUserInfo(req) {
  const user = req.user;
  return {
    id: user.id,
    username: user.username,
    isTotp: req.session.secondFactor === 'totp'
  };
}

//#############################################################################
// Authentication APIs

// Login (username/password)
app.post('/api/sessions', function(req, res, next) {
  passport.authenticate('local', function(err, user, info) {
    if (err) return next(err);
    if (!user) return res.status(401).json(info);

    req.login(user, function(err) {
      if (err) return next(err);

      // All users have TOTP secret, so require TOTP for 2FA
      req.session.secondFactor = 'pending';
      return res.json({
        ...clientUserInfo(req),
        isTotp: false
      });
    });
  })(req, res, next);
});

//----------------------------------------------------------------------------
// TOTP verification (2FA)
app.post('/api/login-totp', isLoggedIn, [
  body('token').isLength({min: 6, max: 6}).withMessage('TOTP token must be 6 digits')
], function(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({error: errors.array()});
  }


  passport.authenticate('totp', function(err, user, info) {
    if (err) return next(err);
    if (!req.user) return res.status(401).json({ error: 'Invalid TOTP code' });

    req.session.secondFactor = 'totp';
    return res.json(clientUserInfo(req));
  })(req, res, next);
});

//----------------------------------------------------------------------------
// Get current session info
app.get('/api/sessions/current', (req, res) => {
  if (req.isAuthenticated()) {
    res.json(clientUserInfo(req));
  } else {
    res.status(401).json({ error: 'Not authenticated' });
  }
});

//----------------------------------------------------------------------------
// Logout, the user is logged out and the session is destroyed
app.delete('/api/sessions/current', (req, res) => {
  req.logout(() => {
    req.session.destroy(() => res.status(204).end());
  });
});

//#############################################################################
// Train Seat Management APIs

//----------------------------------------------------------------------------
// Get all classes (public endpoint for class selection)
app.get('/api/classes', async (req, res) => {
  try {
    const classes = await daoSeat.getAllClasses();
    res.json(classes);
  } catch (err) {
    console.error('Error getting classes:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

//----------------------------------------------------------------------------
// Get seats for a specific class (public endpoint)
app.get('/api/classes/:className/seats', async (req, res) => { 
  try {
    const className = req.params.className.toLowerCase();
    
    // Get all available classes from database to validate
    const availableClasses = await daoSeat.getAllClasses();
    const classNames = availableClasses.map(c => c.name.toLowerCase());
    
    if (!classNames.includes(className)) {
      return res.status(400).json({ error: 'Invalid class name' });
    }

    const classInfo = await daoSeat.getClassByName(className);
    const seats = await daoSeat.getSeatsByClassId(classInfo.id);
    
    // Add seat code (e.g., "1A", "2B") to each seat
    const seatsWithCodes = seats.map(seat => ({
      ...seat,
      code: `${seat.row_number}${seat.seat_position}`,
      isOccupied: seat.reservation_id !== null,
      isOccupiedByUser: false // Will be set to true for authenticated user's seats
    }));

    // If user is authenticated, mark their own seats
    if (req.isAuthenticated()) {
      const userReservations = await daoReservation.getUserReservations(req.user.id);
      const userReservationIds = userReservations.map(r => r.id);
      
      seatsWithCodes.forEach(seat => {
        if (seat.reservation_id && userReservationIds.includes(seat.reservation_id)) {
          seat.isOccupiedByUser = true;
        }
      });
    }

    // Calculate statistics
    const totalSeats = seatsWithCodes.length;
    const occupiedByOthers = seatsWithCodes.filter(s => s.isOccupied && !s.isOccupiedByUser).length;
    const occupiedByUser = seatsWithCodes.filter(s => s.isOccupiedByUser).length;
    const available = seatsWithCodes.filter(s => !s.isOccupied).length;

    res.json({
      class: classInfo,
      seats: seatsWithCodes,
      statistics: {
        total: totalSeats,
        occupiedByOthers,
        occupiedByUser,
        available
        // Note: 'requested' is handled client-side when users are selecting seats
        // before confirming the reservation
      }
    });
  } catch (err) {
    console.error('Error getting seats:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

//#############################################################################
// Reservation Management APIs (requires authentication)

//----------------------------------------------------------------------------
// Get user's reservations
app.get('/api/reservations', isLoggedIn, async (req, res) => {
  try {
    const reservations = await daoReservation.getUserReservations(req.user.id);
    
    // For each reservation, get its seats
    const reservationsWithSeats = await Promise.all(
      reservations.map(async (reservation) => {
        const seats = await daoSeat.getSeatsByReservation(reservation.id);
        return {
          ...reservation,
          seats: seats.map(seat => ({
            ...seat,
            code: `${seat.row_number}${seat.seat_position}`
          }))
        };
      })
    );

    res.json(reservationsWithSeats);
  } catch (err) {
    console.error('Error getting reservations:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

//----------------------------------------------------------------------------
// Get specific reservation by ID
app.get('/api/reservations/:id', isLoggedIn, async (req, res) => {
  try {
    const reservationId = parseInt(req.params.id);
    const reservation = await daoReservation.getReservationById(reservationId, req.user.id);
    
    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found' });
    }

    const seats = await daoSeat.getSeatsByReservation(reservationId);
    const reservationWithSeats = {
      ...reservation,
      seats: seats.map(seat => ({
        ...seat,
        code: `${seat.row_number}${seat.seat_position}`
      }))
    };

    res.json(reservationWithSeats);
  } catch (err) {
    console.error('Error getting reservation:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

//----------------------------------------------------------------------------
// Create a new reservation
app.post('/api/reservations', isLoggedIn, [
  body('className').isLength({min: 1}).withMessage('Class name is required'),
  body('seatIds').isArray({min: 1}).withMessage('At least one seat must be selected'),
  body('seatIds.*').isInt({min: 1}).withMessage('Invalid seat ID')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({error: errors.array()});
  }

  try {
    const { className, seatIds } = req.body;
    
    // Get all available classes from database to validate
    const availableClasses = await daoSeat.getAllClasses();
    const classNames = availableClasses.map(c => c.name.toLowerCase());
    
    if (!classNames.includes(className.toLowerCase())) {
      return res.status(400).json({ error: 'Invalid class name' });
    }
    
    // Get class information
    const classInfo = await daoSeat.getClassByName(className.toLowerCase());
    if (!classInfo) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // For first class reservations, check if user has completed 2FA
    if (className.toLowerCase() === 'first') {
      if (req.session.secondFactor !== 'totp') {
        return res.status(403).json({ 
          error: 'First class reservations require 2FA authentication' 
        });
      }
    }

    // Check if seats are still available
    const availableSeats = await daoSeat.checkSeatsAvailability(seatIds);
    if (!availableSeats) {
      // Get which seats are no longer available
      const unavailableSeats = await daoSeat.getUnavailableSeats(seatIds);
      return res.status(409).json({ 
        error: 'Some seats are no longer available',
        unavailableSeats
      });
    }

    // Create the reservation
    const reservation = await daoReservation.createReservation(
      req.user.id, 
      classInfo.id, 
      seatIds
    );

    res.status(201).json(reservation);
  } catch (err) {
    console.error('Error creating reservation:', err);
    if (err.message === 'Some seats are no longer available') {
      res.status(409).json({ error: err.message });
    } else {
      res.status(500).json({ error: 'Database error' });
    }
  }
});

//----------------------------------------------------------------------------
// Delete a reservation
app.delete('/api/reservations/:id', isLoggedIn, async (req, res) => {
  try {
    const reservationId = parseInt(req.params.id);
    
    const result = await daoReservation.deleteReservation(reservationId, req.user.id);
    res.json(result);
  } catch (err) {
    console.error('Error deleting reservation:', err);
    if (err.message === 'Reservation not found or access denied') {
      res.status(404).json({ error: err.message });
    } else if (err.message === 'Reservation not found') {
      res.status(404).json({ error: err.message });
    } else {
      res.status(500).json({ error: 'Database error' });
    }
  }
});

// activate the server
app.listen(port, (err) => {
  if (err)
    console.log(err);
  else 
    console.log(`Server listening at http://localhost:${port}`);
}); 

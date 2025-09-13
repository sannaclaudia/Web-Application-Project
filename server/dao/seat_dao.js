'use strict';

const db = require('../db');

// Get all classes
exports.getAllClasses = () => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM classes ORDER BY id';
    db.all(sql, [], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Get class by name
exports.getClassByName = (className) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM classes WHERE name = ?';
    db.get(sql, [className], (err, row) => {
      if (err) {
        reject(err);
      } else if (row === undefined) {
        resolve(null);
      } else {
        resolve(row);
      }
    });
  });
};

// Get seats for a specific class by class ID
exports.getSeatsByClassId = (classId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT s.*, c.name as class_name, c.rows, c.seats_per_row
      FROM seats s
      JOIN classes c ON s.class_id = c.id
      WHERE s.class_id = ?
      ORDER BY s.row_number, s.seat_position
    `;
    db.all(sql, [classId], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Get available seats for a specific class
exports.getAvailableSeatsByClassId = (classId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT s.*, c.name as class_name, c.rows, c.seats_per_row
      FROM seats s
      JOIN classes c ON s.class_id = c.id
      WHERE s.class_id = ? AND s.reservation_id IS NULL
      ORDER BY s.row_number, s.seat_position
    `;
    db.all(sql, [classId], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Get seats for a specific reservation
exports.getSeatsByReservation = (reservationId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT s.*, c.name as class_name
      FROM seats s
      JOIN classes c ON s.class_id = c.id
      WHERE s.reservation_id = ?
      ORDER BY s.row_number, s.seat_position
    `;
    db.all(sql, [reservationId], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Check if seats are still available (for reservation confirmation)
exports.checkSeatsAvailability = (seatIds) => {
  return new Promise((resolve, reject) => {
    if (!seatIds || seatIds.length === 0) {
      resolve(true);
      return;
    }
    
    const placeholders = seatIds.map(() => '?').join(',');
    const sql = `SELECT id FROM seats WHERE id IN (${placeholders}) AND reservation_id IS NULL`;
    
    db.all(sql, seatIds, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        // Check if all requested seats are still available
        resolve(rows.length === seatIds.length);
      }
    });
  });
};

// Get unavailable seats from a list (returns seats that are occupied)
exports.getUnavailableSeats = (seatIds) => {
  return new Promise((resolve, reject) => {
    if (!seatIds || seatIds.length === 0) {
      resolve([]);
      return;
    }
    
    const placeholders = seatIds.map(() => '?').join(',');
    const sql = `SELECT id FROM seats WHERE id IN (${placeholders}) AND reservation_id IS NOT NULL`;
    
    db.all(sql, seatIds, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows.map(row => row.id));
      }
    });
  });
};
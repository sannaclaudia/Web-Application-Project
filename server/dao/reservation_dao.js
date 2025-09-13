'use strict';

const db = require('../db');

// Get all reservations for a user
exports.getUserReservations = (userId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT r.*, c.name as class_name
      FROM reservations r
      JOIN classes c ON r.class_id = c.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
    `;
    db.all(sql, [userId], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Get a specific reservation by ID and user ID
exports.getReservationById = (reservationId, userId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT r.*, c.name as class_name
      FROM reservations r
      JOIN classes c ON r.class_id = c.id
      WHERE r.id = ? AND r.user_id = ?
    `;
    db.get(sql, [reservationId, userId], (err, row) => {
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

// Create a new reservation and assign seats to it
exports.createReservation = (userId, classId, seatIds) => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // Generate current timestamp
      const currentTimestamp = new Date().toISOString();
      
      // Insert the reservation
      const insertReservationSql = `
        INSERT INTO reservations (user_id, class_id, created_at)
        VALUES (?, ?, ?)
      `;
      
      db.run(insertReservationSql, [userId, classId, currentTimestamp], function(err) {
        if (err) {
          db.run('ROLLBACK');
          reject(err);
          return;
        }
        
        const reservationId = this.lastID;
        
        // Update seats to assign them to this reservation
        const placeholders = seatIds.map(() => '?').join(',');
        const updateSeatsSql = `
          UPDATE seats 
          SET reservation_id = ? 
          WHERE id IN (${placeholders}) AND reservation_id IS NULL
        `;
        
        db.run(updateSeatsSql, [reservationId, ...seatIds], function(err) {
          if (err) {
            db.run('ROLLBACK');
            reject(err);
            return;
          }
          
          // Check if all seats were successfully reserved
          if (this.changes !== seatIds.length) {
            db.run('ROLLBACK');
            reject(new Error('Some seats are no longer available'));
            return;
          }
          
          db.run('COMMIT', (err) => {
            if (err) {
              db.run('ROLLBACK');
              reject(err);
            } else {
              resolve({
                id: reservationId,
                user_id: userId,
                class_id: classId,
                created_at: currentTimestamp,
                seats_reserved: seatIds.length
              });
            }
          });
        });
      });
    });
  });
};

// Delete a reservation and free its seats
exports.deleteReservation = (reservationId, userId) => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      // First check if the reservation belongs to the user
      const checkReservationSql = `
        SELECT id FROM reservations 
        WHERE id = ? AND user_id = ?
      `;
      
      db.get(checkReservationSql, [reservationId, userId], (err, row) => {
        if (err) {
          db.run('ROLLBACK');
          reject(err);
          return;
        }
        
        if (!row) {
          db.run('ROLLBACK');
          reject(new Error('Reservation not found or access denied'));
          return;
        }
        
        // Free the seats (set reservation_id to NULL)
        const freeSeatsSql = `
          UPDATE seats 
          SET reservation_id = NULL 
          WHERE reservation_id = ?
        `;
        
        db.run(freeSeatsSql, [reservationId], (err) => {
          if (err) {
            db.run('ROLLBACK');
            reject(err);
            return;
          }
          
          // Delete the reservation
          const deleteReservationSql = `
            DELETE FROM reservations 
            WHERE id = ? AND user_id = ?
          `;
          
          db.run(deleteReservationSql, [reservationId, userId], function(err) {
            if (err) {
              db.run('ROLLBACK');
              reject(err);
              return;
            }
            
            if (this.changes === 0) {
              db.run('ROLLBACK');
              reject(new Error('Reservation not found'));
              return;
            }
            
            db.run('COMMIT', (err) => {
              if (err) {
                db.run('ROLLBACK');
                reject(err);
              } else {
                resolve({ 
                  success: true, 
                  message: 'Reservation deleted successfully' 
                });
              }
            });
          });
        });
      });
    });
  });
};
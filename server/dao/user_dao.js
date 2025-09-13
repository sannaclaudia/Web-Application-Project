'use strict';

const db = require('../db');
const crypto = require('crypto');

// Get user by ID
exports.getUserById = (id) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM users WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        reject(err);
      } else if (row === undefined) {
        resolve(false);
      } else {
        const user = {
          id: row.id,
          username: row.username,
          totp_secret: row.totp_secret
        };
        resolve(user);
      }
    });
  });
};

// Get user by username and password (without salt, but using crypto for hashing)
exports.getUser = (username, password) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM users WHERE username = ?';
    db.get(sql, [username], (err, row) => {
      if (err) {
        reject(err);
      } else if (row === undefined) {
        resolve(false);
      } else {
        crypto.scrypt(password, row.salt, 32, (err, hashedPassword) => {
            if (err) reject(err);
            if (!crypto.timingSafeEqual(Buffer.from(row.password_hash, 'hex'), hashedPassword))
                resolve(false);
            else {
                const user = {
                id: row.id,
                username: row.username,
                totp_secret: row.totp_secret
                };
                resolve(user);
            }
        });
      }
    });
  });
};

// Get TOTP secret for user
exports.getTotpSecret = (userId) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT totp_secret FROM users WHERE id = ?';
    db.get(sql, [userId], (err, row) => {
      if (err) {
        reject(err);
      } else if (row === undefined) {
        resolve(null);
      } else {
        resolve(row.totp_secret);
      }
    });
  });
};
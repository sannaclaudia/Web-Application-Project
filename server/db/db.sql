-- Classes table to store train car classes
CREATE TABLE classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    rows INTEGER NOT NULL,
    seats_per_row INTEGER NOT NULL
);

-- Users table
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    salt       TEXT    NOT NULL,
    totp_secret TEXT -- Individual TOTP secret for 2FA users
);

-- Reservations table
CREATE TABLE reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    class_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
);

-- Seats table
CREATE TABLE seats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_id INTEGER NOT NULL,
    row_number INTEGER NOT NULL,
    seat_position TEXT NOT NULL,
    reservation_id INTEGER,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE SET NULL,
    UNIQUE(class_id, row_number, seat_position)
);

-- Insert class configurations
INSERT INTO classes (name, rows, seats_per_row) VALUES
('first', 10, 2),
('second', 15, 3),
('economy', 18, 4);


-- Insert users (passwords and TOTP secrets to be added manually)
INSERT INTO users (username, password_hash, salt, totp_secret) VALUES
('renato', '15d3c4fca80fa608dcedeb65ac10eff78d20c88800d016369a3d2963742ea288', '72e4eeb14def3b21', 'LXBSMDTMSP2I5XFXIYRGFVWSFI'),
('claudia', '15d3c4fca80fa608dcedeb65ac10eff78d20c88800d016369a3d2963742ea288', '72e4eeb14def3b21', 'LXBSMDTMSP2I5XFXIYRGFVWSFI'),
('frank', '15d3c4fca80fa608dcedeb65ac10eff78d20c88800d016369a3d2963742ea288', '72e4eeb14def3b21', 'LXBSMDTMSP2I5XFXIYRGFVWSFI'),
('cristina', '15d3c4fca80fa608dcedeb65ac10eff78d20c88800d016369a3d2963742ea288', '72e4eeb14def3b21', 'LXBSMDTMSP2I5XFXIYRGFVWSFI'),
('mari', '15d3c4fca80fa608dcedeb65ac10eff78d20c88800d016369a3d2963742ea288', '72e4eeb14def3b21', 'LXBSMDTMSP2I5XFXIYRGFVWSFI');

-- Generate all seats for first class (10 rows × 2 seats = 20 seats)
INSERT INTO seats (class_id, row_number, seat_position, reservation_id) VALUES
-- First class seats (class_id = 1)
(1, 1, 'A', NULL), (1, 1, 'B', NULL),
(1, 2, 'A', NULL), (1, 2, 'B', NULL),
(1, 3, 'A', NULL), (1, 3, 'B', NULL),
(1, 4, 'A', NULL), (1, 4, 'B', NULL),
(1, 5, 'A', NULL), (1, 5, 'B', NULL),
(1, 6, 'A', NULL), (1, 6, 'B', NULL),
(1, 7, 'A', NULL), (1, 7, 'B', NULL),
(1, 8, 'A', NULL), (1, 8, 'B', NULL),
(1, 9, 'A', NULL), (1, 9, 'B', NULL),
(1, 10, 'A', NULL), (1, 10, 'B', NULL);

-- Generate all seats for second class (15 rows × 3 seats = 45 seats)
INSERT INTO seats (class_id, row_number, seat_position, reservation_id) VALUES
-- Second class seats (class_id = 2)
(2, 1, 'A', NULL), (2, 1, 'B', NULL), (2, 1, 'C', NULL),
(2, 2, 'A', NULL), (2, 2, 'B', NULL), (2, 2, 'C', NULL),
(2, 3, 'A', NULL), (2, 3, 'B', NULL), (2, 3, 'C', NULL),
(2, 4, 'A', NULL), (2, 4, 'B', NULL), (2, 4, 'C', NULL),
(2, 5, 'A', NULL), (2, 5, 'B', NULL), (2, 5, 'C', NULL),
(2, 6, 'A', NULL), (2, 6, 'B', NULL), (2, 6, 'C', NULL),
(2, 7, 'A', NULL), (2, 7, 'B', NULL), (2, 7, 'C', NULL),
(2, 8, 'A', NULL), (2, 8, 'B', NULL), (2, 8, 'C', NULL),
(2, 9, 'A', NULL), (2, 9, 'B', NULL), (2, 9, 'C', NULL),
(2, 10, 'A', NULL), (2, 10, 'B', NULL), (2, 10, 'C', NULL),
(2, 11, 'A', NULL), (2, 11, 'B', NULL), (2, 11, 'C', NULL),
(2, 12, 'A', NULL), (2, 12, 'B', NULL), (2, 12, 'C', NULL),
(2, 13, 'A', NULL), (2, 13, 'B', NULL), (2, 13, 'C', NULL),
(2, 14, 'A', NULL), (2, 14, 'B', NULL), (2, 14, 'C', NULL),
(2, 15, 'A', NULL), (2, 15, 'B', NULL), (2, 15, 'C', NULL);

-- Generate all seats for economy class (18 rows × 4 seats = 72 seats)
INSERT INTO seats (class_id, row_number, seat_position, reservation_id) VALUES
-- Economy class seats (class_id = 3)
(3, 1, 'A', NULL), (3, 1, 'B', NULL), (3, 1, 'C', NULL), (3, 1, 'D', NULL),
(3, 2, 'A', NULL), (3, 2, 'B', NULL), (3, 2, 'C', NULL), (3, 2, 'D', NULL),
(3, 3, 'A', NULL), (3, 3, 'B', NULL), (3, 3, 'C', NULL), (3, 3, 'D', NULL),
(3, 4, 'A', NULL), (3, 4, 'B', NULL), (3, 4, 'C', NULL), (3, 4, 'D', NULL),
(3, 5, 'A', NULL), (3, 5, 'B', NULL), (3, 5, 'C', NULL), (3, 5, 'D', NULL),
(3, 6, 'A', NULL), (3, 6, 'B', NULL), (3, 6, 'C', NULL), (3, 6, 'D', NULL),
(3, 7, 'A', NULL), (3, 7, 'B', NULL), (3, 7, 'C', NULL), (3, 7, 'D', NULL),
(3, 8, 'A', NULL), (3, 8, 'B', NULL), (3, 8, 'C', NULL), (3, 8, 'D', NULL),
(3, 9, 'A', NULL), (3, 9, 'B', NULL), (3, 9, 'C', NULL), (3, 9, 'D', NULL),
(3, 10, 'A', NULL), (3, 10, 'B', NULL), (3, 10, 'C', NULL), (3, 10, 'D', NULL),
(3, 11, 'A', NULL), (3, 11, 'B', NULL), (3, 11, 'C', NULL), (3, 11, 'D', NULL),
(3, 12, 'A', NULL), (3, 12, 'B', NULL), (3, 12, 'C', NULL), (3, 12, 'D', NULL),
(3, 13, 'A', NULL), (3, 13, 'B', NULL), (3, 13, 'C', NULL), (3, 13, 'D', NULL),
(3, 14, 'A', NULL), (3, 14, 'B', NULL), (3, 14, 'C', NULL), (3, 14, 'D', NULL),
(3, 15, 'A', NULL), (3, 15, 'B', NULL), (3, 15, 'C', NULL), (3, 15, 'D', NULL),
(3, 16, 'A', NULL), (3, 16, 'B', NULL), (3, 16, 'C', NULL), (3, 16, 'D', NULL),
(3, 17, 'A', NULL), (3, 17, 'B', NULL), (3, 17, 'C', NULL), (3, 17, 'D', NULL),
(3, 18, 'A', NULL), (3, 18, 'B', NULL), (3, 18, 'C', NULL), (3, 18, 'D', NULL);

-- Create some sample reservations (IDs will be auto-generated)
-- User 1 reservations
INSERT INTO reservations (user_id, class_id) VALUES
(1, 1), -- First class reservation
(1, 1); -- Another first class reservation

-- User 2 reservations  
INSERT INTO reservations (user_id, class_id) VALUES
(2, 2), -- Second class reservation
(2, 3); -- Economy class reservation

-- User 3 reservations
INSERT INTO reservations (user_id, class_id) VALUES
(3, 1), -- First class reservation
(3, 2), -- Second class reservation
(3, 3); -- Economy class reservation

-- Assign some sample seats to reservations
-- Note: In a real application, this would be done through the reservation creation API
-- We use a subquery approach to avoid hard-coding reservation IDs

-- Assign seats for user 1's first class reservations
UPDATE seats SET reservation_id = (
    SELECT r.id FROM reservations r 
    WHERE r.user_id = 1 AND r.class_id = 1 
    ORDER BY r.id LIMIT 1
) WHERE class_id = 1 AND row_number = 1 AND seat_position IN ('A', 'B');

UPDATE seats SET reservation_id = (
    SELECT r.id FROM reservations r 
    WHERE r.user_id = 1 AND r.class_id = 1 
    ORDER BY r.id LIMIT 1 OFFSET 1
) WHERE class_id = 1 AND row_number = 2 AND seat_position IN ('A', 'B');

-- Assign seats for user 2's reservations
UPDATE seats SET reservation_id = (
    SELECT r.id FROM reservations r 
    WHERE r.user_id = 2 AND r.class_id = 2 
    LIMIT 1
) WHERE class_id = 2 AND row_number = 1 AND seat_position IN ('A', 'B');

UPDATE seats SET reservation_id = (
    SELECT r.id FROM reservations r 
    WHERE r.user_id = 2 AND r.class_id = 3 
    LIMIT 1
) WHERE class_id = 3 AND row_number = 1 AND seat_position IN ('A', 'B', 'C');

-- Assign seats for user 3's reservations
UPDATE seats SET reservation_id = (
    SELECT r.id FROM reservations r 
    WHERE r.user_id = 3 AND r.class_id = 1 
    LIMIT 1
) WHERE class_id = 1 AND row_number = 3 AND seat_position = 'A';

UPDATE seats SET reservation_id = (
    SELECT r.id FROM reservations r 
    WHERE r.user_id = 3 AND r.class_id = 2 
    LIMIT 1
) WHERE class_id = 2 AND row_number = 2 AND seat_position IN ('A', 'B');

UPDATE seats SET reservation_id = (
    SELECT r.id FROM reservations r 
    WHERE r.user_id = 3 AND r.class_id = 3 
    LIMIT 1
) WHERE class_id = 3 AND row_number = 2 AND seat_position = 'A';
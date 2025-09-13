
# Exam #3: "Train"
## Student: s343470 SANNA CLAUDIA 

## React Client Application Routes

- Route `/`: Main train seat management page - shows public seat availability for anonymous users, reservation interface for authenticated users
- Route `/login`: Authentication page with username/password login and optional TOTP 2FA verification
- Route `*`: 404 Not Found page for invalid routes

## API Server

### Authentication APIs
- POST `/api/sessions` - Login with credentials: `{ username, password }` → user object or requires 2FA
- POST `/api/login-totp` - Complete 2FA: `{ token }` → authenticated user object  
- GET `/api/sessions/current` - Get current session info → user object if authenticated
- DELETE `/api/sessions/current` - Logout current user → 204 No Content

### Train Management APIs  
- GET `/api/classes` - Get all train classes → array of class objects with seat configuration
- GET `/api/classes/:className/seats` - Get seats for specific class → seats array with availability status

### Reservation APIs (Authentication Required)
- GET `/api/reservations` - Get user's reservations → array of reservation objects with seat details
- GET `/api/reservations/:id` - Get specific reservation → reservation object (only if owned by user)
- POST `/api/reservations` - Create reservation: `{ className, seatIds }` → created reservation object
- DELETE `/api/reservations/:id` - Delete reservation → 204 No Content (only if owned by user)

## Database Tables

- Table `users` - User authentication data: columns (id, username, password_hash, salt, totp_secret)
- Table `classes` - Train class configurations: columns (id, name, rows, seats_per_row)  
- Table `reservations` - Reservation records: columns (id, user_id, class_id, created_at)
- Table `seats` - Individual seat records: columns (id, class_id, row_number, seat_position, reservation_id)

## Main React Components

- `App` (in `App.jsx`): Main component handling routing and authentication state management
- `TrainLayout` (in `Layout.jsx`): Main train interface with seat visualization and reservation management
- `SeatManagement` (in `SeatManagement.jsx`): Interactive seat grid with selection and booking functionality
- `ReservationsList` (in `ReservationsList.jsx`): User reservations sidebar with CRUD operations
- `LoginForm` (in `LoginForm.jsx`): Authentication form with username/password and TOTP 2FA support
- `Navbar` (in `Navbar.jsx`): Navigation bar displaying authentication status and logout functionality

## Screenshot


![Loing Page](./img/Login.png)

![Public Home Page](./img/Public_Home.png)

![Logged User Home Page](./img/User_Home.png)

![Totp Verification page](./img/Totp.png)

![Not Found](./img/Not_Found.png)

## Users Credentials

All users use the same password: `pwd`
- Username: `renato`, Password: `pwd` 
- Username: `claudia`, Password: `pwd`   
- Username: `frank`, Password: `pwd` 
- Username: `cristina`, Password: `pwd` 
- Username: `mari`, Password: `pwd` 


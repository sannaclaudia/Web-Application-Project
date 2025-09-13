const SERVER_URL = 'http://localhost:3001/api/';

//----------------------------------------------------------------------------
/**
 * Utility function for parsing the HTTP response.
 */
function getJson(httpResponsePromise) {
  // server API always return JSON, in case of error the format is the following { error: <message> } 
  return new Promise((resolve, reject) => {
    httpResponsePromise
      .then((response) => {
        if (response.ok) {
          // Handle 204 No Content (no body to parse)
          if (response.status === 204) {
            resolve({});
          } else {
            response.json()
              .then(json => resolve(json))
              .catch(err => reject({ error: "Cannot parse server response" }))
          }
        } else {
          response.json()
            .then(obj => reject(obj))
            .catch(err => reject({ error: "Cannot parse server response" }))
        }
      })
      .catch(err => reject({ error: "Cannot communicate" }))
  });
}

//############################################################################
// TRAIN CLASSES AND SEATS
//############################################################################

// Fetch all available classes (public endpoint)
const getClasses = async () => {
  return getJson(
    fetch(SERVER_URL + 'classes', { credentials: 'include' })
  );
};

//----------------------------------------------------------------------------
// Fetch seats for a specific class (public endpoint)
const getSeats = async (className) => {
  return getJson(
    fetch(SERVER_URL + `classes/${className}/seats`, { credentials: 'include' })
  );
};

//############################################################################
// RESERVATIONS
//############################################################################

// Fetch all user's reservations (requires authentication)
const getReservations = async () => {
  return getJson(
    fetch(SERVER_URL + 'reservations', { credentials: 'include' })
  );
};

//----------------------------------------------------------------------------
// Fetch a specific reservation by ID (requires authentication)
const getReservation = async (id) => {
  return getJson(
    fetch(SERVER_URL + `reservations/${id}`, { credentials: 'include' })
  );
};

//----------------------------------------------------------------------------
// Create a new reservation (requires authentication)
const createReservation = async (className, seatIds) => {
  return getJson(
    fetch(SERVER_URL + 'reservations', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ className, seatIds })
    })
  );
};

//----------------------------------------------------------------------------
// Delete a reservation by ID (requires authentication)
const deleteReservation = async (id) => {
  return getJson(
    fetch(SERVER_URL + `reservations/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    })
  );
};

//############################################################################
// AUTHENTICATION and 2FA
//############################################################################

// Log in a user with credentials
const logIn = async (credentials) => {
  return getJson(
    fetch(SERVER_URL + 'sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(credentials)
    })
  );
};

//----------------------------------------------------------------------------
// Verify a TOTP token for 2FA
const logInTotp = async (token) => {
  return getJson(
    fetch(SERVER_URL + 'login-totp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ token })
    })
  );
};

//----------------------------------------------------------------------------
// Log out the current user
const logOut = async () => {
  return getJson(
    fetch(SERVER_URL + 'sessions/current', {
      method: 'DELETE',
      credentials: 'include'
    })
  );
};

//----------------------------------------------------------------------------
// Fetch information about the currently logged-in user
const getUserInfo = async () => {
  return getJson(
    fetch(SERVER_URL + 'sessions/current', {
      credentials: 'include'
    })
  );
};

//----------------------------------------------------------------------------
// Export all API functions
const API = {
  getClasses,
  getSeats,
  getReservations,
  getReservation,
  createReservation,
  deleteReservation,
  logIn,
  logInTotp,
  logOut,
  getUserInfo,
};

//----------------------------------------------------------------------------
export default API;
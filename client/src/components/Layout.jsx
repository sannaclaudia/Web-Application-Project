import { useState, useEffect } from 'react';
import { Row, Col, Container } from 'react-bootstrap';
import API from '../API';

import Navbar from './Navbar';
import LoginForm from './LoginForm';
import SeatManagement from './SeatManagement';
import ReservationsList from './ReservationsList';

//------------------------------------------------------------------------
// --- Login Layout ---
function LoginLayout({ onLogin, totpRequired, onTotp, onSkipTotp, onBackToTrainSeats }) {
  return (
    <Container>
      <Row className="justify-content-center">
        <Col xs={12} sm={10} md={8} lg={6}>
          <div className="card shadow-lg border-0" style={{ background: 'rgba(255, 255, 255, 0.95)', borderRadius: '15px' }}>
            <div className="card-body">
              <LoginForm 
                onLogin={onLogin} 
                totpRequired={totpRequired} 
                onTotp={onTotp}
                onSkipTotp={onSkipTotp}
                onBackToTrainSeats={onBackToTrainSeats}
              />
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
}

//------------------------------------------------------------------------
// --- Main Train Layout ---
function TrainLayout({ user, onLogout, showMessage }) {

  // ###########################################################################
  // STATE MANAGEMENT
  // ###########################################################################

  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('economy');
  const [seats, setSeats] = useState([]);
  const [classInfo, setClassInfo] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [mode, setMode] = useState('public'); // 'public', 'new-reservation', 'view-reservation'
  const [loading, setLoading] = useState(false);


  // ###########################################################################
  // EFFECTS
  // ###########################################################################

  // Load classes on mount
  useEffect(() => {
    loadClasses();
  }, []);

  // Load seats when class changes
  useEffect(() => {
    loadSeats();
  }, [selectedClass]);

  // Load user reservations when user logs in
  useEffect(() => {
    if (user) {
      loadUserReservations();
      setMode('new-reservation');
    } else {
      setReservations([]);
      setSelectedReservation(null);
      setMode('public');
    }
  }, [user]);

  // ###########################################################################
  // API CALLS
  // ###########################################################################

  const loadClasses = async () => {
    try {
      const classData = await API.getClasses();
      setClasses(classData);
    } catch (err) {
      showMessage('Failed to load class information', 'danger');
    }
  };

  const loadSeats = async () => {
    setLoading(true);
    try {
      const data = await API.getSeats(selectedClass);
      setSeats(data.seats);
      setClassInfo(data.class);
    } catch (err) {
      showMessage('Failed to load seat information', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadUserReservations = async () => {
    if (!user) return;
    
    try {
      const userReservations = await API.getReservations();
      setReservations(userReservations);
    } catch (err) {
      showMessage('Failed to load reservations', 'danger');
    }
  };

  // ###########################################################################
  // HANDLERS
  // ###########################################################################

  const handleClassSelect = (className) => {
    setSelectedClass(className);
    setSelectedReservation(null);
    if (user) {
      setMode('new-reservation');
    }
  };

  const handleNewReservation = () => {
    // React will group these two "set" instructions and runs them together
    setSelectedReservation(null);
    setMode('new-reservation');
  };

  const handleReservationSelect = (reservation) => {
    setSelectedReservation(reservation);
    setSelectedClass(reservation.class_name);
    setMode('view-reservation');
  };

  const onReservationSuccess = async (reservation) => {
    showMessage(`Reservation created successfully! Reservation ID: #${reservation.id}`, 'success');
    await loadUserReservations();
    await loadSeats(); // Refresh seats to show new occupation
    setMode('new-reservation');
  };

  const handleReservationDelete = async (reservationId) => {
    try {
      await API.deleteReservation(reservationId);
      showMessage('Reservation deleted successfully!', 'success');
      await loadUserReservations();
      await loadSeats(); // Refresh seats to show freed seats
      setSelectedReservation(null);
      setMode('new-reservation');
    } catch (err) {
      showMessage('Failed to delete reservation', 'danger');
      console.error('Delete reservation error:', err);
      throw err; // Re-throw so ReservationsList can handle the error state
    }
  };

  const createReservation = async (className, seatIds) => {
    // Validation
    if (seatIds.length === 0) {
      throw new Error('Please select at least one seat');
    }

    if (className === 'first' && !user?.isTotp) {
      throw new Error('First class reservations require 2FA authentication');
    }

    try {
      const reservation = await API.createReservation(className, seatIds);
      return reservation;
    } catch (err) {
      // Refresh seats on any error to show current state
      await loadSeats();
      throw new Error(err.error || 'Failed to create reservation');
    }
  };

  //----------------------------------------------------------------------------
  return (
    <div>
      <Row>
        <Col>
          <Navbar user={user} onLogout={onLogout} />
        </Col>
      </Row>

      <Container className="py-4">
        <Row className="g-4">
          {/* Left Column - Reservations List (only for authenticated users) */}
          {user && (
            <Col xs={12} lg={4}>
              <div className="card shadow-lg border-0" style={{ background: 'rgba(255, 255, 255, 0.95)', borderRadius: '15px' }}>
                <div className="card-body">
                  <ReservationsList
                    reservations={reservations}
                    selectedReservation={selectedReservation}
                    onReservationSelect={handleReservationSelect}
                    onNewReservation={handleNewReservation}
                    onDeleteReservation={handleReservationDelete}
                    loading={false}
                  />
                </div>
              </div>
            </Col>
          )}

          {/* Right Column - Seat Management */}
          <Col xs={12} lg={user ? 8 : 12}>
            <div className="card shadow-lg border-0" style={{ background: 'rgba(255, 255, 255, 0.95)', borderRadius: '15px' }}>
              <div className="card-body">
                <SeatManagement
                  mode={mode}
                  selectedReservation={selectedReservation}
                  onReservationCreate={onReservationSuccess}
                  user={user}
                  selectedClass={selectedClass}
                  onClassSelect={handleClassSelect}
                  apiCreateReservation={createReservation}
                  showMessage={showMessage}
                  seats={seats}
                  classInfo={classInfo}
                  classes={classes}
                  loading={loading}
                />
              </div>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
}

//------------------------------------------------------------------------
// --- Not Found Layout ---
function NotFoundLayout() {
  return (
    <Container>
      <Row className="justify-content-center mt-5">
        <Col xs={12} md={8} className="text-center">
          <div className="card shadow-lg border-0" style={{ background: 'rgba(255, 255, 255, 0.95)', borderRadius: '15px' }}>
            <div className="card-body p-5">
              <h2 className="text-danger mb-4 fw-bold">404 - Page Not Found</h2>
              <p className="lead text-muted mb-4">
                Sorry, the page you are looking for doesn't exist or has been moved.
              </p>
              <div className="d-flex gap-3 justify-content-center flex-wrap">
                <a href="/">
                  <button 
                    className="btn btn-primary btn-lg" 
                    style={{ borderRadius: '25px' }}
                  >
                    <i className="bi bi-train-front-fill me-2"></i>
                    Go to Train Seats
                  </button>
                </a>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
}

//-----------------------------------------------------------------------------
export { NotFoundLayout, LoginLayout, TrainLayout };
export default TrainLayout;
import { useState, useEffect } from 'react';
import { Row, Col, Button, Form, Spinner } from 'react-bootstrap';

function SeatManagement({ 
  mode = 'public', // 'public', 'new-reservation', 'view-reservation'
  selectedReservation = null,
  onReservationCreate,
  user,
  selectedClass = 'economy',
  onClassSelect,
  // API function passed as props
  apiCreateReservation,
  showMessage,
  // Data passed as props
  seats = [],
  classInfo = null,
  classes = [],
  loading = false
}) {

  // ###########################################################################
  // STATE
  // ###########################################################################

  const [statistics, setStatistics] = useState({
    total: 0,
    occupiedByOthers: 0,
    occupiedByUser: 0,
    available: 0,
    requested: 0
  });
  const [requestedSeats, setRequestedSeats] = useState(new Set());
  const [autoSelectCount, setAutoSelectCount] = useState('');
  const [conflictSeats, setConflictSeats] = useState(new Set());
  const [showConflict, setShowConflict] = useState(false);
  const [pendingConflictSeats, setPendingConflictSeats] = useState(new Set());
  const [isAutoSelectValid, setIsAutoSelectValid] = useState(true);
  const [autoSelectError, setAutoSelectError] = useState('');

  // Generate class configurations from server data
  const getClassConfig = (className) => {
    const classData = classes.find(c => c.name === className);
    if (!classData) return null;
    
    const seatLabels = [];
    for (let i = 0; i < classData.seats_per_row; i++) {
      seatLabels.push(String.fromCharCode(65 + i)); // A, B, C, D...
    }
    
    return {
      rows: classData.rows,
      seatsPerRow: classData.seats_per_row,
      seatLabels
    };
  };

  // ###########################################################################
  // EFFECTS
  // ###########################################################################

  // Clear requested seats when class changes or user changes (login/logout)
  useEffect(() => {
    setRequestedSeats(new Set());
    setAutoSelectCount('');
    setConflictSeats(new Set());
    setShowConflict(false);
    setPendingConflictSeats(new Set());
    setIsAutoSelectValid(true);
    setAutoSelectError('');
  }, [selectedClass, user]);

  // Update statistics when seats or requested seats change
  useEffect(() => {
    updateStatistics();
  }, [seats, requestedSeats]);

  // Validate auto-select input when it changes
  useEffect(() => {
    validateAutoSelectInput();
  }, [autoSelectCount]);

  // Handle conflict detection when seats are updated after a failed reservation
  useEffect(() => {
    if (pendingConflictSeats.size > 0 && seats.length > 0) {
      // Find seats that were requested but are now occupied by others
      const conflictSeatIds = new Set();
      pendingConflictSeats.forEach(seatId => {
        const seat = seats.find(s => s.id === seatId);
        if (seat && seat.isOccupied && !seat.isOccupiedByUser) {
          conflictSeatIds.add(seatId);
        }
      });
      
      if (conflictSeatIds.size > 0) {
        // Remove conflicted seats from requested seats immediately
        setRequestedSeats(prev => {
          const newRequestedSeats = new Set(prev);
          conflictSeatIds.forEach(seatId => {
            newRequestedSeats.delete(seatId);
          });
          return newRequestedSeats;
        });
        
        // Show conflict highlighting
        setConflictSeats(conflictSeatIds);
        setShowConflict(true);
        
        // Show notification message about the conflict
        const conflictSeatsText = Array.from(conflictSeatIds)
          .map(seatId => {
            const seat = seats.find(s => s.id === seatId);
            return seat ? seat.code : seatId;
          })
          .join(', ');
          
        if (showMessage) {
          showMessage(
            `Reservation failed! The following seats were taken by other users during your selection: ${conflictSeatsText}. Please select different seats.`,
            'warning'
          );
        }
        
        // Hide conflict highlighting after 7 seconds (seats will then show as red/occupied)
        setTimeout(() => {
          setShowConflict(false);
          setConflictSeats(new Set());
        }, 7000);
      } else {
        // No specific conflicts found, but there was still an error
        // This could happen if all requested seats became unavailable
        if (showMessage) {
          showMessage(
            `Reservation failed! Some of the selected seats are no longer available. Please try selecting different seats.`,
            'warning'
          );
        }
      }
      
      // Clear pending conflict seats
      setPendingConflictSeats(new Set());
    }
  }, [pendingConflictSeats]);

  // ###########################################################################
  // HELPER FUNCTIONS
  // ###########################################################################

  const updateStatistics = () => {
    // If the number of seats for the current class is undefined it returns
    if (!seats.length) return;

    const stats = {
      total: seats.length,
      occupiedByOthers: seats.filter(s => s.isOccupied && !s.isOccupiedByUser).length,
      occupiedByUser: seats.filter(s => s.isOccupiedByUser).length,
      available: seats.filter(s => !s.isOccupied && !requestedSeats.has(s.id)).length,
      requested: requestedSeats.size
    };
    setStatistics(stats);
  };

  const validateAutoSelectInput = () => {
    if (!autoSelectCount || autoSelectCount === '') {
      setIsAutoSelectValid(true);
      setAutoSelectError('');
      return;
    }

    const count = Number(autoSelectCount);
    if (isNaN(count) || count < 0 || count === 0 || !Number.isInteger(count)) {
      setIsAutoSelectValid(false);
      setAutoSelectError('Please enter a valid positive integer');
      return;
    }

    const availableSeats = seats.filter(s => !s.isOccupied);
    const maxPossible = availableSeats.length;

    if (count > maxPossible) {
      setIsAutoSelectValid(false);
      setAutoSelectError(`Cannot select ${count} seats. Only ${maxPossible} seats are available.`);
      return;
    }

    setIsAutoSelectValid(true);
    setAutoSelectError('');
  };


  // Function to get the current status of a specific seat in order to render it properly
  const getSeatStatus = (seat) => {
    if (mode === 'view-reservation' && selectedReservation) {
      // In view mode, show reservation seats in purple
      const reservationSeatIds = selectedReservation.seats?.map(s => s.id) || [];
      if (reservationSeatIds.includes(seat.id)) {
        return 'reservation';
      }
    }

    if (conflictSeats.has(seat.id) && showConflict) {
      return 'conflict';
    }

    if (requestedSeats.has(seat.id)) {
      return 'requested';
    }

    if (seat.isOccupiedByUser) {
      return 'occupiedByUser';
    }

    if (seat.isOccupied) {
      return 'occupiedByOthers';
    }

    return 'available';
  };

  // Function to get the color of the specific seat based on the status to render it
  const getSeatColor = (status) => {
    const colors = {
      available: '#28a745',      // Green
      occupiedByOthers: '#dc3545', // Red
      occupiedByUser: '#fd7e14',   // Orange
      requested: '#ffc107',        // Yellow
      reservation: '#6f42c1',      // Purple
      conflict: '#007bff'          // Blue
    };
    return colors[status] || '#6c757d';
  };

  const canClickSeat = (seat) => {
    if (mode === 'public' || mode === 'view-reservation') return false;
    return !seat.isOccupied;
  };

  // ###########################################################################
  // HANDLERS
  // ###########################################################################

  const handleSeatClick = (seat) => {
    if (!canClickSeat(seat)) return;

    const newRequestedSeats = new Set(requestedSeats);
    
    if (requestedSeats.has(seat.id)) {
      newRequestedSeats.delete(seat.id);
    } else {
      newRequestedSeats.add(seat.id);
    }
    
    setRequestedSeats(newRequestedSeats);
  };

  const handleAutoSelect = () => {
    const count = parseInt(autoSelectCount);

    const availableSeats = seats.filter(s => !s.isOccupied);
    const currentRequested = Array.from(requestedSeats);

    
    // If requesting more than currently selected, add random seats
    if (count > currentRequested.length) {
      const seatsToAdd = count - currentRequested.length;
      const availableNotRequested = availableSeats.filter(s => !requestedSeats.has(s.id));
      
      // Check if we have enough available seats to add
      if (seatsToAdd > availableNotRequested.length) {
        if (showMessage) {
          showMessage(
            `Cannot add ${seatsToAdd} more seats. Only ${availableNotRequested.length} additional seats are available.`,
            'warning'
          );
        }
        return;
      }
      
      // Randomly select additional seats
      const shuffled = [...availableNotRequested].sort(() => 0.5 - Math.random());
      const newSeats = shuffled.slice(0, seatsToAdd);
      
      const newRequestedSeats = new Set(requestedSeats);
      newSeats.forEach(seat => newRequestedSeats.add(seat.id));

      setRequestedSeats(newRequestedSeats);
    } 
    // If requesting fewer than currently selected, remove random seats
    else if (count < currentRequested.length) {
      const seatsToRemove = currentRequested.length - count;
      const shuffled = [...currentRequested].sort(() => 0.5 - Math.random());
      const seatsToKeep = shuffled.slice(seatsToRemove);
      
      setRequestedSeats(new Set(seatsToKeep));
    }

    showMessage(
            `Autoselection succeeded`,
            'info'
          );
  };

  const handleConfirmReservation = async () => {
    if (requestedSeats.size === 0) {
      if (showMessage) {
        showMessage('Please select at least one seat before confirming the reservation.', 'warning');
      }
      return;
    }

    // Check if user has 2FA for first class
    if (selectedClass === 'first' && !user?.isTotp) {
      if (showMessage) {
        showMessage(
          'First class reservations require 2FA authentication. Please complete the two-factor authentication to book first class seats.',
          'warning'
        );
      }
      return;
    }

    try {
      const reservation = await apiCreateReservation(selectedClass, Array.from(requestedSeats));
      
      // Clear requested seats and any conflict highlighting
      setRequestedSeats(new Set());
      setAutoSelectCount('');
      setConflictSeats(new Set());
      setShowConflict(false);
      setPendingConflictSeats(new Set());
      
      if (onReservationCreate) {
        onReservationCreate(reservation);
      }
    } catch (err) {
      // Handle conflict highlighting
      if (err.message?.includes('no longer available') || err.message?.includes('Some seats are no longer available')) {
        // Set the seats that need to be checked for conflicts after the parent refreshes the seat data
        setPendingConflictSeats(new Set(requestedSeats));
      }
      // Error will be handled by parent component
      throw err;
    }
  };

  const handleConfirmReservationClick = async () => {
    try {
      await handleConfirmReservation();
    } catch (err) {
      // Handle errors that are not conflicts (these should show generic error messages)
      if (!(err.message?.includes('no longer available') || err.message?.includes('Some seats are no longer available'))) {
        if (showMessage) {
          showMessage(err.message || 'Failed to create reservation', 'danger');
        }
      }
      // Conflict errors are handled by the effect above, so we don't show additional messages for them
    }
  };

  // ###########################################################################
  // RENDER HELPERS
  // ###########################################################################

  const renderSeat = (seat) => {
    const status = getSeatStatus(seat);
    const color = getSeatColor(status);
    const clickable = canClickSeat(seat);
    
    return (
      <Button
        key={seat.id}
        variant="outline-secondary"
        size="sm"
        className="m-1 seat-button"
        style={{
          backgroundColor: color,
          borderColor: color,
          color: 'white',
          minWidth: '50px',
          minHeight: '40px',
          fontSize: '0.8rem',
          fontWeight: 'bold',
          cursor: clickable ? 'pointer' : 'not-allowed',
          opacity: clickable ? 1 : 0.8
        }}
        onClick={() => handleSeatClick(seat)}
        disabled={!clickable}
      >
        {seat.code}
      </Button>
    );
  };

  const renderClassSelector = () => {
    if (mode === 'view-reservation') return null;
    
    return (
      <div className="mb-4">
        <h5 className="fw-bold mb-3">
          <i className="bi bi-train-front me-2"></i>
          Select Class
        </h5>
        <div className="btn-group" role="group">
          {classes.map(classData => (
            <Button
              key={classData.name}
              variant={selectedClass === classData.name ? 'primary' : 'outline-primary'}
              onClick={() => onClassSelect && onClassSelect(classData.name)}
              className="fw-bold text-capitalize"
            >
              {classData.name} Class
            </Button>
          ))}
        </div>
      </div>
    );
  };

  const renderSeatGrid = () => {
    if (!classInfo || !seats.length) return null;

    const config = getClassConfig(selectedClass);
    if (!config) return null;

    const seatRows = [];

    for (let row = 1; row <= config.rows; row++) {
      const rowSeats = seats.filter(seat => seat.row_number === row);
      seatRows.push(
        <div key={row} className="d-flex align-items-center justify-content-center mb-2">
          <span className="me-2 fw-bold" style={{ minWidth: '30px' }}>{row}</span>
          {rowSeats.map(seat => renderSeat(seat))}
        </div>
      );
    }

    return (
      <div className="seat-grid mb-4">
        <h5 className="fw-bold mb-3">
          <i className="bi bi-grid-3x3-gap me-2"></i>
          {classInfo.name.charAt(0).toUpperCase() + classInfo.name.slice(1)} Class Seats
        </h5>
        <div className="border rounded p-3 bg-light">
          {seatRows}
        </div>
      </div>
    );
  };

  const renderStatistics = () => {
    return (
      <div className="mb-4">
        <h5 className="fw-bold mb-3">
          <i className="bi bi-bar-chart me-2"></i>
          Seat Statistics
        </h5>
        <Row>
          <Col md={2} className="mb-2">
            <div className="p-2 rounded text-center" style={{ backgroundColor: '#f8f9fa' }}>
              <strong>{statistics.total}</strong>
              <br />
              <small>Total</small>
            </div>
          </Col>
          <Col md={2} className="mb-2">
            <div className="p-2 rounded text-center" style={{ backgroundColor: '#f8d7da' }}>
              <strong>{statistics.occupiedByOthers}</strong>
              <br />
              <small>Occupied</small>
            </div>
          </Col>
          { user && (
            <Col md={2} className="mb-2">
              <div className="p-2 rounded text-center" style={{ backgroundColor: '#ffeaa7' }}>
                <strong>{statistics.occupiedByUser}</strong>
                <br />
                <small>My Seats</small>
              </div>
            </Col>
          )}
          <Col md={2} className="mb-2">
            <div className="p-2 rounded text-center" style={{ backgroundColor: '#d4edda' }}>
              <strong>{statistics.available}</strong>
              <br />
              <small>Available</small>
            </div>
          </Col>
          {mode === 'new-reservation' && (
            <Col md={2} className="mb-2">
              <div className="p-2 rounded text-center" style={{ backgroundColor: '#fff3cd' }}>
                <strong>{statistics.requested}</strong>
                <br />
                <small>Requested</small>
              </div>
            </Col>
          )}
        </Row>
      </div>
    );
  };

  const renderAutoSelect = () => {
    if (mode !== 'new-reservation') return null;

    return (
      <div className="mb-4">
        <h5 className="fw-bold mb-3">
          <i className="bi bi-shuffle me-2"></i>
          Auto Select Seats
        </h5>
        <Row className="align-items-end">
          <Col md={4}>
            <Form.Group>
              <Form.Label>Number of seats</Form.Label>
              <Form.Control
                type="number"
                min="0"
                max={seats.filter(s => !s.isOccupied).length}
                value={autoSelectCount}
                onChange={(e) => setAutoSelectCount(e.target.value)}
                placeholder="Enter number"
                isInvalid={!isAutoSelectValid && autoSelectCount !== ''}
              />
              <Form.Text className="text-muted">
                Max {seats.filter(s => !s.isOccupied).length} available seats
              </Form.Text>
              {!isAutoSelectValid && autoSelectError && (
                <Form.Control.Feedback type="invalid">
                  {autoSelectError}
                </Form.Control.Feedback>
              )}
            </Form.Group>
          </Col>
          <Col md={4}>
            <Button
              variant={!isAutoSelectValid && autoSelectCount !== '' ? 'danger' : 'info'}
              onClick={handleAutoSelect}
              disabled={!autoSelectCount || loading || (!isAutoSelectValid && autoSelectCount !== '')}
              className="fw-bold"
            >
              <i className={`bi ${!isAutoSelectValid && autoSelectCount !== '' ? 'bi-x-circle' : 'bi-shuffle'} me-2`}></i>
              {!isAutoSelectValid && autoSelectCount !== '' ? 'Cannot Select' : 'Auto Select'}
            </Button>
          </Col>
        </Row>
      </div>
    );
  };

  const renderReservationActions = () => {
    if (mode !== 'new-reservation') return null;

    const isFirstClassWithoutTotp = selectedClass === 'first' && !user?.isTotp;
    const hasSeatsSelected = requestedSeats.size > 0;

    return (
      <div className="d-flex flex-column gap-3">
        <div className="d-flex gap-3">
          <Button
            variant={isFirstClassWithoutTotp && hasSeatsSelected ? "warning" : "success"}
            size="lg"
            onClick={handleConfirmReservationClick}
            disabled={requestedSeats.size === 0 || loading}
            className="fw-bold"
          >
            {isFirstClassWithoutTotp && hasSeatsSelected ? (
              <>
                <i className="bi bi-shield-exclamation me-2"></i>
                2FA Required ({requestedSeats.size} seats)
              </>
            ) : (
              <>
                <i className="bi bi-check-circle me-2"></i>
                Confirm Reservation ({requestedSeats.size} seats)
              </>
            )}
          </Button>
        
        <Button
          variant="outline-secondary"
          size="lg"
          onClick={() => {
            setRequestedSeats(new Set());
            setAutoSelectCount('');
          }}
          disabled={requestedSeats.size === 0 || loading}
          className="fw-bold"
        >
          <i className="bi bi-x-circle me-2"></i>
          Clear Selection
        </Button>
        </div>
      </div>
    );
  };

  // ###########################################################################
  // MAIN RENDER
  // ###########################################################################

  if (loading && !seats.length) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Loading seat information...</p>
      </div>
    );
  }

  return (
    <div className="seat-management">

      {renderClassSelector()}
      {renderSeatGrid()}
      {renderStatistics()}
      {renderAutoSelect()}
      {renderReservationActions()}
    </div>
  );
}

//-----------------------------------------------------------------------------
export default SeatManagement;

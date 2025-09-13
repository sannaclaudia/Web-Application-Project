import { useState } from 'react';
import { Button, ListGroup, Badge, Spinner, Modal } from 'react-bootstrap';
import dayjs from 'dayjs';
import 'dayjs/locale/it';

function ReservationsList({ 
  reservations = [],
  selectedReservation = null,
  onReservationSelect,
  onNewReservation,
  onDeleteReservation,
  loading = false
}) {

  // ###########################################################################
  // STATE
  // ###########################################################################

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [reservationToDelete, setReservationToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ###########################################################################
  // HANDLERS
  // ###########################################################################

  const handleDeleteReservation = (reservationId) => {
    // Find the reservation to delete for better user experience
    const reservation = reservations.find(r => r.id === reservationId);
    setReservationToDelete(reservation || { id: reservationId });
    setShowDeleteModal(true);
  };

  const confirmDeleteReservation = async () => {
    if (!reservationToDelete) return;
    
    setIsDeleting(true);
    try {
      if (onDeleteReservation) {
        await onDeleteReservation(reservationToDelete.id);
      }
      setShowDeleteModal(false);
      setReservationToDelete(null);
    } catch (err) {
      // Error handling will be done by parent component
      console.error('Delete reservation error:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const cancelDeleteReservation = () => {
    if (!isDeleting) {
      setShowDeleteModal(false);
      setReservationToDelete(null);
    }
  };

  const handleReservationClick = (reservation) => {
    if (onReservationSelect) {
      onReservationSelect(reservation);
    }
  };

  const handleNewReservationClick = () => {
    if (onNewReservation) {
      onNewReservation();
    }
  };

  // ###########################################################################
  // RENDER HELPERS
  // ###########################################################################

  const getClassBadgeVariant = (className) => {
    switch (className) {
      case 'first':
        return 'primary';
      case 'second':
        return 'info';
      case 'economy':
        return 'success';
      default:
        return 'secondary';
    }
  };

  const formatDate = (dateString) => {
    return dayjs(dateString).locale('it').format('DD MMM YYYY, HH:mm');
  };

  const renderReservationItem = (reservation) => {
    const isSelected = selectedReservation?.id === reservation.id;
    
    return (
      <ListGroup.Item
        key={reservation.id}
        className={`d-flex justify-content-between align-items-start ${isSelected ? 'border-primary bg-light' : ''}`}
        style={{ cursor: 'pointer' }}
      >
        <div 
          className="ms-2 me-auto flex-grow-1"
          onClick={() => handleReservationClick(reservation)}
        >
          <div className="fw-bold d-flex align-items-center mb-1">
            <i className="bi bi-ticket-perforated me-2"></i>
            Reservation #{reservation.id}
            <Badge 
              bg={getClassBadgeVariant(reservation.class_name)} 
              className="ms-2 text-capitalize"
            >
              {reservation.class_name}
            </Badge>
          </div>
          <div className="d-flex flex-column">
            <small className="text-muted mb-1">
              <i className="bi bi-calendar3 me-1"></i>
              {formatDate(reservation.created_at)}
            </small>
            <small className="text-muted">
              <i className="bi bi-geo-alt me-1"></i>
              {reservation.seats?.length || 0} seat{reservation.seats?.length !== 1 ? 's' : ''}
              {reservation.seats && reservation.seats.length > 0 && (
                <span className="ms-2">
                  ({reservation.seats.map(seat => seat.code).join(', ')})
                </span>
              )}
            </small>
          </div>
        </div>
        
        <div className="d-flex flex-column align-items-end">
          <Button
            variant="outline-danger"
            size="sm"
            onClick={(e) => {
              e.stopPropagation(); //Without it, clicking the delete button would trigger both the delete handler and any click handlers on parent elements (like selecting the reservation)
              handleDeleteReservation(reservation.id);
            }}
            className="mb-1"
            title="Delete reservation"
          >
            <i className="bi bi-trash"></i>
          </Button>
          {isSelected && (
            <small className="text-primary fw-bold">
              <i className="bi bi-eye-fill me-1"></i>
              Viewing
            </small>
          )}
        </div>
      </ListGroup.Item>
    );
  };

  // ###########################################################################
  // MAIN RENDER
  // ###########################################################################

  if (loading) {
    return (
      <div className="text-center py-4">
        <Spinner animation="border" variant="primary" />
        <p className="mt-2">Loading reservations...</p>
      </div>
    );
  }

  return (
    <div className="reservations-list">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="fw-bold mb-0">
          <i className="bi bi-list-ul me-2"></i>
          My Reservations
        </h5>
        <Badge bg="secondary">{reservations.length}</Badge>
      </div>


      {/* New Reservation Button */}
      <Button
        variant="success"
        className="w-100 fw-bold mb-3"
        onClick={handleNewReservationClick}
        style={{ 
          borderRadius: '10px',
          padding: '12px'
        }}
      >
        <i className="bi bi-plus-circle me-2"></i>
        New Reservation
      </Button>

      {/* Reservations List */}
      {reservations.length === 0 ? (
        <div className="text-center py-4">
          <div className="text-muted">
            <i className="bi bi-inbox" style={{ fontSize: '3rem' }}></i>
            <p className="mt-2">No reservations yet</p>
            <small>Click "New Reservation" to book your first train seat!</small>
          </div>
        </div>
      ) : (
        <ListGroup className="reservation-list">
          {reservations.map(reservation => renderReservationItem(reservation))}
        </ListGroup>
      )}

      {/* Help Text */}
      <div className="mt-3">
        <small className="text-muted">
          <i className="bi bi-info-circle me-1"></i>
          Click on a reservation to view its seats on the right panel
        </small>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal 
        show={showDeleteModal} 
        onHide={cancelDeleteReservation}
        centered
        backdrop={isDeleting ? 'static' : true}
        keyboard={!isDeleting}
        className="confirmation-modal"
      >
        <Modal.Header 
          closeButton={!isDeleting} 
          className="border-0 pb-2"
          style={{ borderRadius: '15px 15px 0 0' }}
        >
          <Modal.Title className="fw-bold d-flex align-items-center">
            <i className="bi bi-trash me-2 text-danger"></i>
            Delete Reservation
          </Modal.Title>
        </Modal.Header>
        
        <Modal.Body className="py-4">
          <p className="mb-0 fs-6">
            {reservationToDelete 
              ? `Are you sure you want to delete reservation #${reservationToDelete.id}? This action cannot be undone and will free all associated seats.`
              : 'Are you sure you want to delete this reservation?'
            }
          </p>
        </Modal.Body>
        
        <Modal.Footer 
          className="border-0 pt-2" 
          style={{ borderRadius: '0 0 15px 15px' }}
        >
          <Button
            variant="outline-secondary"
            onClick={cancelDeleteReservation}
            disabled={isDeleting}
            className="fw-bold"
            style={{ borderRadius: '8px' }}
          >
            <i className="bi bi-x-circle me-2"></i>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={confirmDeleteReservation}
            disabled={isDeleting}
            className="fw-bold"
            style={{ borderRadius: '8px' }}
          >
            {isDeleting ? (
              <>
                <Spinner size="sm" className="me-2" />
                Deleting...
              </>
            ) : (
              <>
                <i className="bi bi-check-circle me-2"></i>
                Delete
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

//-----------------------------------------------------------------------------
export default ReservationsList;

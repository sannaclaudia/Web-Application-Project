import { Toast, ToastContainer } from 'react-bootstrap';
import { useEffect } from 'react';

function ToastNotification({ message, type = 'danger', show, onClose, duration = 4000 }) {

  // This use Effect is used to automatically close the notification after 4 seconds
  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        if (onClose) onClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [show]);

  // This function is used when the user manually closes the Toast notification
  const handleClose = () => {
    if (onClose) onClose();
  };

  const getToastIcon = (type) => {
    switch (type) {
      case 'success':
        return 'bi-check-circle-fill';
      case 'warning':
        return 'bi-exclamation-triangle-fill';
      case 'danger':
        return 'bi-x-circle-fill';
      default:
        return 'bi-info-circle-fill';
    }
  };

  // BG in bootstrap is the background
  const getToastBg = (type) => {
    switch (type) {
      case 'success':
        return 'success';
      case 'warning':
        return 'warning';
      case 'danger':
        return 'danger';
      default:
        return 'primary';
    }
  };

  return (
    <ToastContainer 
      position="top-end" 
      className="p-3"
      style={{ 
        position: 'fixed', 
        top: '20px', 
        right: '20px', 
        zIndex: 9999 
      }}
    >
      <Toast 
        show={show} 
        onClose={handleClose}
        bg={getToastBg(type)}
        className="text-white border-0 shadow-lg"
        style={{ 
          borderRadius: '10px',
          maxWidth: '400px'
        }}
      >
        <Toast.Header className="border-0">
          <i className={`bi ${getToastIcon(type)} me-2`}></i>
          <strong className="me-auto">
            {type}
          </strong>
        </Toast.Header>
        <Toast.Body className="fw-medium">
          {message}
        </Toast.Body>
      </Toast>
    </ToastContainer>
  );
}

export default ToastNotification;

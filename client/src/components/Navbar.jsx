import { Navbar, Nav, Button, Container } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

function NavigationBar({ user, onLogout }) {
  const navigate = useNavigate();

  // ###########################################################################
  // HANDLERS
  // ###########################################################################

  // Handle logout
  const handleLogout = async () => {
    try {
      await onLogout();
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  // Handle login button click
  const handleLoginClick = () => {
    navigate("/login");
  };

  //-----------------------------------------------------------------------------
  // Render the navigation bar
  return (
    <Navbar 
      expand="lg" 
      className="shadow-sm"
      style={{ 
        background: 'linear-gradient(90deg, #1e40af 0%, #3b82f6 100%)',
        borderBottom: '3px solid #1e3a8a'
      }}
    >
      <Container>
        {/* Brand/Logo */}
        <Navbar.Brand 
          className="text-white fw-bold d-flex align-items-center"
          style={{ fontSize: '1.5rem' }}
        >
          <i className="bi bi-train-front-fill me-2" style={{ fontSize: '2rem' }}></i>
          Train Reservation
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          
          {/* User Info and Authentication */}
          <Nav className="ms-auto align-items-center">
            {user ? (
              <>
                {/* User Info */}
                <Nav.Item className="text-white me-3 d-flex align-items-center">
                  <div className="d-flex align-items-center">
                    <div 
                      className="rounded-circle d-flex align-items-center justify-content-center me-2"
                      style={{ 
                        width: '35px', 
                        height: '35px', 
                        background: 'rgba(255, 255, 255, 0.2)',
                        border: '2px solid rgba(255, 255, 255, 0.3)'
                      }}
                    >
                      <i className="bi bi-person-fill text-white"></i>
                    </div>
                    <div className="d-flex flex-column">
                      <span className="fw-bold" style={{ fontSize: '0.9rem' }}>
                        {user.username}
                      </span>
                      <small className="opacity-75" style={{ fontSize: '0.75rem' }}>
                        {user.isTotp ? (
                          <>
                            <i className="bi bi-shield-check me-1"></i>
                            2FA Verified
                          </>
                        ) : (
                          <>
                            <i className="bi bi-shield-exclamation me-1"></i>
                            Limited Access
                          </>
                        )}
                      </small>
                    </div>
                  </div>
                </Nav.Item>

                {/* Logout Button */}
                <Button
                  variant="outline-light"
                  onClick={handleLogout}
                  className="fw-bold border-2"
                  style={{ 
                    borderRadius: '8px',
                    padding: '8px 16px'
                  }}
                >
                  <i className="bi bi-box-arrow-right me-2"></i>
                  Logout
                </Button>
              </>
            ) : (
              /* Login Button */
              <Button
                variant="light"
                onClick={handleLoginClick}
                className="fw-bold shadow-sm"
                style={{ 
                  borderRadius: '8px',
                  padding: '8px 20px',
                  color: '#1e40af'
                }}
              >
                <i className="bi bi-box-arrow-in-right me-2"></i>
                Login
              </Button>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

//-----------------------------------------------------------------------------
export default NavigationBar;

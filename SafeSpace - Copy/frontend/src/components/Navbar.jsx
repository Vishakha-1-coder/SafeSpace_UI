import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from "../context/AuthContext"
import { signOut } from "firebase/auth"
import { auth } from "../firebaseClient"

import './Navbar.css';
import { FiGrid, FiPlusSquare, FiAlertTriangle, FiUser, FiLogOut, FiLogIn } from 'react-icons/fi';

export default function Navbar() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await signOut(auth)
    navigate("/")
  }

  return (
    <nav className="navbar">
      {/* Brand/Logo remains on the left */}
      <Link className="navbar-brand" to="/">
        <div className="logo-icon">🛡️</div>
        <h1>SafeSpace</h1>
      </Link>

      {/* Wrapper for all links and buttons on the right */}
      <div className="navbar-links-wrapper">
        {user ? (
          <>
            <NavLink className="nav-link" to="/dashboard"><span>Dashboard</span></NavLink>
            <NavLink className="nav-link" to="/add-camera"><span>Add Camera</span></NavLink>
            <NavLink className="nav-link" to="/alerts"><span>Alerts</span></NavLink>
            <NavLink className="nav-link" to="/profile"><FiUser /><span>Profile</span></NavLink>
            <button className="navbar-button logout" onClick={handleLogout}><FiLogOut /><span>Logout</span></button>
          </>
        ) : (
          <>
            <Link className="nav-link" to="/login"><FiLogIn /><span>Login</span></Link>
            <Link className="navbar-button" to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}

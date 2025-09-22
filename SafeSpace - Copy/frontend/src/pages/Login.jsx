import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth, db } from '../firebaseClient'
import { ref, update } from "firebase/database"
import './Auth.css';
import { FiMail, FiLock } from 'react-icons/fi';
export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")  
  const [loading, setLoading] = useState(false);
  const handleLogin = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const userCred = await signInWithEmailAndPassword(auth, email, password)
      const user = userCred.user

      // Refresh user state to check verification
      await user.reload()

      if (!user.emailVerified) {
        setError("Please verify your email before logging in.")
        await signOut(auth)
        return
      }

      // ✅ Update Realtime Database with latest info
      const userRef = ref(db, `users/${user.uid}`)
      await update(userRef, {
        email: user.email,
        emailVerified: true,
        lastLogin: new Date().toISOString(), // optional: track logins
      })

      // ✅ Store token for backend API calls
      const token = await user.getIdToken()
      localStorage.setItem("token", token)

      navigate('/dashboard')
    } catch (err) {
      console.error("Login error:", err)
      setError("Login failed. Please check your credentials.")
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-container">
        <div className="auth-header">
          <div className="auth-logo">
            <div className="logo-icon">🛡️</div>
            <h1>SafeSpace</h1>
          </div>
          <h2 className="auth-title">Welcome Back</h2>
          <p className="auth-subtitle">Sign in to access your security dashboard.</p>
        </div>

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <div className="input-group">
              <FiMail className="input-icon" />
              <input
                id="email"
                type="email"
                className="auth-input"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-group">
              <FiLock className="input-icon" />
              <input
                id="password"
                type="password"
                className="auth-input"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-footer">
          <p>Don't have an account? <Link to="/register">Register here</Link></p>
        </div>
      </div>
    </div>
  );
}
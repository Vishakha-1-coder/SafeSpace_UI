import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { createUserWithEmailAndPassword, sendEmailVerification } from "firebase/auth"
import { ref, set } from "firebase/database"
import { auth, db } from "../firebaseClient"
import './Auth.css';
import { FiMail, FiLock, FiUser, FiSmartphone, FiBriefcase, FiHash } from 'react-icons/fi';
export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    email: "",
    password: "",
    name: "",
    mobile: "",
    department: "",
    id: ""
  })
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false);
  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError("")

    const allowedDomains = ["student.mes.ac.in", "mumbaipolice.gov.in"]
    const emailDomain = form.email.split("@")[1]

    if (!allowedDomains.includes(emailDomain)) {
      setError("Only student.mes.ac.in and mumbaipolice.gov.in emails are allowed.")
      return
    }
    const mobileRegex = /^\d{10}$/;
  if (!mobileRegex.test(form.mobile)) {
    setError("Mobile number must be exactly 10 digits.")
    return
  }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, form.email, form.password)
      const user = userCredential.user

      // ✅ Send verification email
      await sendEmailVerification(user)

      // ✅ Save data to Realtime Database
      await set(ref(db, "users/" + user.uid), {
        name: form.name,
        mobile: form.mobile,
        department: form.department,
        id: form.id,
        email: user.email,
        emailVerified: false,
        createdAt: new Date().toISOString(), // helpful for tracking
        role: emailDomain === "mumbaipolice.gov.in" ? "authority" : "student" // auto-assign role
      })

      alert("Verification email sent. Please check your inbox before logging in.")
      navigate("/login")
    } catch (err) {
      console.error("Registration error:", err)
      setError("Registration failed: " + err.message)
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
          <h2 className="auth-title">Create an Account</h2>
          <p className="auth-subtitle">Join the SafeSpace security network.</p>
        </div>

        <form onSubmit={handleRegister}>
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <div className="input-group">
              <FiUser className="input-icon" />
              <input id="name" name="name" type="text" className="auth-input" placeholder="John Doe" onChange={handleChange} required />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <div className="input-group">
              <FiMail className="input-icon" />
              <input id="email" name="email" type="email" className="auth-input" placeholder="you@example.com" onChange={handleChange} required />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-group">
              <FiLock className="input-icon" />
              <input id="password" name="password" type="password" className="auth-input" placeholder="Create a strong password" onChange={handleChange} required />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="id">ID</label>
            <div className="input-group">
              <FiHash className="input-icon" />
              <input
                id="id"
                name="id"
                type="text"
                className="auth-input"
                placeholder="ID"
                value={form.id}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="department">Department</label>
            <div className="input-group">
              <FiBriefcase className="input-icon" />
              <input
                id="department"
                name="department"
                type="text"
                className="auth-input"
                placeholder="Department"
                value={form.department}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="mobile">Mobile Number</label>
            <div className="input-group">
              <FiSmartphone className="input-icon" />
              <input
                id="mobile"
                name="mobile"
                type="text"
                className="auth-input"
                placeholder="Mobile Number"
                value={form.mobile}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          {error && <div className="error-message">{error}</div>}
          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          <p>Already have an account? <Link to="/login">Sign In</Link></p>
        </div>
      </div>
    </div>
  );
}
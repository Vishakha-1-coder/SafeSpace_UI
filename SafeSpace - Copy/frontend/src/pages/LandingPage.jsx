import { Link } from 'react-router-dom';
import { useAuth } from "../context/AuthContext";
import './LandingPage.css'; 
import { FiArrowRight, FiEye, FiBell, FiHardDrive } from 'react-icons/fi';
import RobotImage from '../assets/robot-dashboard.png';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div>
      <div className="landing-container">
        <div className="landing-content">
          <h1 className="landing-title">
            Intelligent Surveillance, <br />
            <span className="highlight">Instant Alerts.</span>
          </h1>
          <p className="landing-subtitle">
            Welcome to SafeSpace, an AI-powered anomaly detection system designed to enhance security through real-time video analysis and immediate threat notification.
          </p>
          <Link to={user ? "/dashboard" : "/login"} className="landing-cta">
            <span>{user ? "Go to Dashboard" : "Get Started"}</span>
            <FiArrowRight />
          </Link>
        </div>
        <div className="landing-visual">
          <img src={RobotImage} alt="Surveillance Robot Illustration" />
        </div>
      </div>

      <section className="services-section">
        <h2 className="services-title">Our Core Features</h2>
        <div className="services-grid">
          <div className="service-card">
            <FiEye className="service-icon" />
            <h3>Real-Time Detection</h3>
            <p>Our AI model analyzes video feeds live, identifying suspicious activities and potential threats as they happen.</p>
          </div>
          <div className="service-card">
            <FiBell className="service-icon" />
            <h3>Instant Notifications</h3>
            <p>Receive immediate alerts via the dashboard, browser notifications, or other integrated channels when an anomaly is detected.</p>
          </div>
          <div className="service-card">
            <FiHardDrive className="service-icon" />
            <h3>Secure Cloud Archiving</h3>
            <p>Anomalous video frames are automatically uploaded and stored securely in the cloud for review and evidence.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
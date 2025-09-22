// src/components/Dashboard.js

import { useEffect, useState } from "react";
import { db } from "../firebaseClient";
import { ref as dbRef, onValue } from "firebase/database";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import './Dashboard.css';
// 👇 Unused icons are removed
import { FiVideo, FiAlertTriangle, FiCheckCircle, FiBarChart2 } from 'react-icons/fi';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const [stats, setStats] = useState({ cameras: 0, activeAlerts: 0, totalDetections: 0 });
  const [loading, setLoading] = useState(true);

  // ... (useEffect hook remains the same)
  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, (user) => {
      setLoading(false);
      if (!user) {
        setStats({ cameras: 0, activeAlerts: 0, totalDetections: 0 });
        return;
      }
      const camerasRef = dbRef(db, `users/${user.uid}/cameras`);
      onValue(camerasRef, (snapshot) => {
        const data = snapshot.val() || {};
        const cams = Object.values(data);
        const totalCameras = cams.length;
        const activeAlerts = cams.filter(cam => cam.anomaliesDetected).length;
        const totalDetections = cams.reduce((sum, cam) => sum + (cam.anomalyFrames?.length || 0), 0);
        setStats({ cameras: totalCameras, activeAlerts, totalDetections });
      });
    });
    return () => unsub();
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Dashboard Overview</h1>
        <p>Real-time system status and security metrics.</p>
      </div>

      {/* 👇 Main content now only contains the stats grid 👇 */}
      <div className="dashboard-main-content">
        <motion.div
          className="stats-grid"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div className="stat-card" variants={itemVariants}>
            <FiVideo className="stat-icon" />
            <div className="stat-info">
              <h2>{stats.cameras}</h2>
              <p>Total Cameras</p>
            </div>
          </motion.div>
          <motion.div className="stat-card" variants={itemVariants}>
            <FiAlertTriangle className="stat-icon" />
            <div className="stat-info">
              <h2>{stats.activeAlerts}</h2>
              <p>Active Alerts</p>
            </div>
          </motion.div>
          <motion.div className="stat-card" variants={itemVariants}>
            <FiCheckCircle className="stat-icon" />
            <div className="stat-info">
              <h2>{stats.cameras - stats.activeAlerts}</h2>
              <p>Safe Zones</p>
            </div>
          </motion.div>
          <motion.div className="stat-card" variants={itemVariants}>
            <FiBarChart2 className="stat-icon" />
            <div className="stat-info">
              <h2>{stats.totalDetections}</h2>
              <p>Total Detections</p>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
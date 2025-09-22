import { useEffect, useState } from "react";
import { db } from "../firebaseClient";
import { ref as dbRef, onValue } from "firebase/database";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import './Alerts.css';
export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const auth = getAuth();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setAlerts([]);
        return;
      }

      const camerasRef = dbRef(db, `users/${user.uid}/cameras`);
      onValue(camerasRef, (snapshot) => {
        const data = snapshot.val() || {};
        const cams = Object.values(data);

        // Filter only cameras where anomaly is detected
        const anomalies = cams
          .filter((cam) => cam.anomaliesDetected)
          .map((cam) => ({
            cameraName: cam.cameraId || "Unknown Camera",
            tag: cam.location || "Unknown Location",
            time: cam.timestamp
              ? new Date(cam.timestamp).toLocaleString()
              : "Unknown Time",
          }));

        setAlerts(anomalies);
      });
    });

    return () => unsub();
  }, []);

  return (
    <div className="container mt-4">
      <h1 className="mb-4">Alerts & Incidents</h1>
      {alerts.length > 0 ? (
        <div className="list-group">
          {alerts.map((a, idx) => (
            <div key={idx} className="list-group-item">
              <h5 className="text-info">
                {a.cameraName} - {a.tag}
              </h5>
              <p>Detected at: {a.time}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-muted">No alerts detected yet.</p>
      )}
    </div>
  );
}

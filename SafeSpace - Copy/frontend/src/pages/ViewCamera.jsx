import React, { useState } from "react";
import "./ViewCamera.css"; // we'll define red border here

const ViewCamera = ({ cameraId, location, videoUrl }) => {
  const [hasAnomaly, setHasAnomaly] = useState(false);

  const checkForAnomalies = async () => {
    const formData = new FormData();
    formData.append("video", videoFile); // replace this with uploaded video reference

    const response = await axios.post("http://localhost:8000/detect-anomaly/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    if (response.data.anomalies_detected > 0) {
      setHasAnomaly(true);
    }
  };

  return (
    <div className={`camera-card ${hasAnomaly ? "anomaly" : ""}`}>
      <h3>Camera ID: {cameraId}</h3>
      <p>Location: {location}</p>
      {hasAnomaly && <span className="anomaly-alert">⚠️ Anomaly Detected</span>}
      <video width="100%" controls>
        <source src={videoUrl} type="video/mp4" />
      </video>
      <button onClick={checkForAnomalies}>Run Anomaly Check</button>
    </div>
  );
};

export default ViewCamera;

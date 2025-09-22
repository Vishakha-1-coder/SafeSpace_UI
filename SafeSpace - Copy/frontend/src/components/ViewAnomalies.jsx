import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function ViewAnomalies() {
  const location = useLocation();
  const navigate = useNavigate();
  const [selectedFrame, setSelectedFrame] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Get camera data from navigation state
  const cameraData = location.state?.camera;
  const anomalyFrames = location.state?.anomalyFrames || [];
  const videoUrl = location.state?.videoUrl;
  const cameraId = location.state?.cameraId;
  const cameraLocation = location.state?.location;

  useEffect(() => {
    // Redirect back if no camera data
    if (!cameraData) {
      navigate('/add-camera');
    }
  }, [cameraData, navigate]);

  const openFrameModal = (frameUrl) => {
    setSelectedFrame(frameUrl);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedFrame(null);
  };

  const downloadFrame = (frameUrl, index) => {
    const link = document.createElement('a');
    link.href = frameUrl;
    link.download = `anomaly_frame_${cameraId}_${index + 1}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!cameraData) {
    return (
      <div className="container my-5">
        <div className="alert alert-warning">
          No camera data found. Redirecting...
        </div>
      </div>
    );
  }

  return (
    <div className="container my-5">
      {/* Header */}
      <div className="row mb-4">
        <div className="col">
          <button
            className="btn btn-outline-secondary mb-3"
            onClick={() => navigate(-1)}
          >
            ← Back to Cameras
          </button>
          <h2 className="mb-0">
            Anomaly Detection Results
          </h2>
          <p className="text-danger">
            Camera: <strong>{cameraId}</strong> | Location: <strong>{cameraLocation || 'Not specified'}</strong>
          </p>
        </div>
      </div>

      {/* Summary Card */}
      <div className="row mb-4">
        <div className="col-md-4">
          <div className="card border-danger">
            <div className="card-body text-center">
              <h5 className="card-title text-danger">
                <i className="fas fa-exclamation-triangle"></i> Anomalies Detected
              </h5>
              <h2 className="text-danger">{anomalyFrames.length}</h2>
              <p className="card-text">Suspicious frames found</p>
            </div>
          </div>
        </div>
        <div className="col-md-8">
          <div className="card">
            <div className="card-body">
              <h6 className="card-title" style={{ color: "#d0d0d0ff" }}>Original Video</h6>
              {videoUrl ? (
                <video
                  controls
                  src={videoUrl}
                  style={{ maxWidth: '100%', height: 'auto', display: 'block', margin: '0 auto' }}
              />
              ) : (
                <div className="alert alert-info">
                  Video not available
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Anomaly Frames Grid */}
      {anomalyFrames.length > 0 ? (
        <>
          <div className="row mb-3">
            <div className="col">
              <h4>Anomaly Frames</h4>
              <p style={{ color: "#d0d0d0ff" }}>
                Click on any frame to view in full size. Right-click to download.
              </p>
            </div>
          </div>
          <div className="row">
            {anomalyFrames.map((frameUrl, index) => (
              <div key={index} className="col-md-4 col-lg-3 mb-4">
                <div className="card border-warning">
                  <div className="card-header bg-warning bg-opacity-10 d-flex justify-content-between align-items-center">
                    <small className="text-warning fw-bold">
                      Frame #{index + 1}
                    </small>
                     

                    <div className="btn-group btn-group-sm">
                      <button className="btn btn-sm btn-outline-primary" title="View Full Size" onClick={() => openFrameModal(frameUrl)}>
                      <i className="bi bi-search"></i>
                    </button>
                    <button className="btn btn-sm btn-outline-success" title="Download Frame" onClick={() => downloadFrame(frameUrl, index)}>
                      <i className="bi bi-download"></i>
                    </button>
                    </div>
                  </div>
                  <div className="card-body p-2">
                    <img
                      src={frameUrl}
                      alt={`Anomaly frame ${index + 1}`}
                      className="card-img-top"
                      style={{ 
                        height: '200px', 
                        objectFit: 'cover', 
                        cursor: 'pointer' 
                      }}
                      onClick={() => openFrameModal(frameUrl)}
                      onError={(e) => {
                        e.target.src = '/placeholder-error.png';
                        e.target.alt = 'Failed to load image';
                      }}
                    />
                  </div>
                  
                </div>
              </div>
              
            ))}
          </div>
        </>
      ) : (
        <div className="row">
          <div className="col">
            <div className="alert alert-info">
              <h5>No Anomaly Frames Available</h5>
              <p>No anomaly frames were detected or saved for this video.</p>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="row mt-5">
        <div className="col">
          <div className="d-flex gap-2">
            <button
              className="btn btn-primary"
              onClick={() => navigate('/add-camera')}
            >
              Upload Another Video
            </button>
            <button
              className="btn btn-outline-secondary"
              onClick={() => window.print()}
            >
              Print Report
            </button>
            {anomalyFrames.length > 0 && (
              <button
                className="btn btn-success"
                onClick={() => {
                  // Download all frames as a report
                  anomalyFrames.forEach((frameUrl, index) => {
                    setTimeout(() => downloadFrame(frameUrl, index), index * 200);
                  });
                }}
              >
                Download All Frames
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full Size Image Modal */}
      {isModalOpen && selectedFrame && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
          onClick={closeModal}
        >
          <div className="modal-dialog modal-xl modal-dialog-centered">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h5 className="modal-title">Anomaly Frame - Full Size</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={closeModal}
                ></button>
              </div>
              <div className="modal-body text-center p-0">
                <img
                  src={selectedFrame}
                  alt="Full size anomaly frame"
                  className="img-fluid w-100"
                  style={{ maxHeight: '70vh', objectFit: 'contain' }}
                />
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-success"
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = selectedFrame;
                    link.download = `anomaly_frame_${cameraId}_fullsize.jpg`;
                    link.click();
                  }}
                >
                 Download This Frame
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={closeModal}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
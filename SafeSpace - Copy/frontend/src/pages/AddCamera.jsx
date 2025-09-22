import { useState, useEffect, useRef } from 'react';
import { db, auth } from '../firebaseClient';
import { onAuthStateChanged } from 'firebase/auth';
import { ref as dbRef, push, onValue, remove, set } from 'firebase/database';
import axios from 'axios';
import './AddCamera.css';
import { FiUploadCloud, FiWifi, FiCamera, FiTrash2, FiMapPin, FiVideo, FiPlus, FiTag, FiLoader, FiCheckCircle, FiAlertTriangle } from 'react-icons/fi';

// Ensure this URL matches your running FastAPI backend
const BACKEND_URL = "http://localhost:8000";
let ws = null;

export default function AddCamera() {
    const [analysisType, setAnalysisType] = useState(null);
    const [currentUser, setCurrentUser] = useState(null);
    const [uploadedCameras, setUploadedCameras] = useState([]);
    
    // State for the Upload Form
    const [form, setForm] = useState({ cameraId: '', location: '', file: null });
    const [isProcessing, setIsProcessing] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [statusText, setStatusText] = useState('');

    // State for the Webcam
    const [isStreaming, setIsStreaming] = useState(false);
    const [webcamStatus, setWebcamStatus] = useState('idle'); // 'idle', 'normal', 'anomaly'
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const configSectionRef = useRef(null); // Ref for smooth scrolling

    // Effect for smooth scrolling when an analysis type is chosen
    useEffect(() => {
        if (analysisType && configSectionRef.current) {
            configSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, [analysisType]);

    // Effect for Firebase Authentication and Data Loading
    useEffect(() => {
        const unsub = onAuthStateChanged(auth, (user) => {
            if (user) {
                setCurrentUser(user);
                const camerasRef = dbRef(db, `users/${user.uid}/cameras`);
                onValue(camerasRef, (snapshot) => {
                    const data = snapshot.val() || {};
                    const camerasList = Object.entries(data).map(([key, value]) => ({ key, ...value }));
                    setUploadedCameras(camerasList);
                });
            } else {
                setCurrentUser(null);
                setUploadedCameras([]);
            }
        });
        return () => unsub();
    }, []);

    // Effect for managing native WebSocket connection and events
    useEffect(() => {
        let anomalyTimer;
        let frameInterval;
        if (isStreaming) {
            ws = new window.WebSocket(`ws://localhost:8000/ws/detect-webcam`);
            ws.onopen = () => setWebcamStatus('normal');
            ws.onclose = () => setWebcamStatus('idle');
            ws.onerror = () => setWebcamStatus('idle');
            ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                if (data.anomaly) {
                    setWebcamStatus('anomaly');
                    clearTimeout(anomalyTimer);
                    anomalyTimer = setTimeout(() => setWebcamStatus('normal'), 2000);
                }
            };

            frameInterval = setInterval(() => {
                if (videoRef.current && canvasRef.current && videoRef.current.readyState === 4 && ws && ws.readyState === 1) {
                    const video = videoRef.current;
                    const canvas = canvasRef.current;
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    const context = canvas.getContext('2d');
                    context.drawImage(video, 0, 0, canvas.width, canvas.height);
                    ws.send(canvas.toDataURL('image/jpeg', 0.8));
                }
            }, 100); // 10 FPS

            return () => {
                clearInterval(frameInterval);
                clearTimeout(anomalyTimer);
                if (ws) ws.close();
            };
        } else {
            setWebcamStatus('idle');
        }
    }, [isStreaming]);

    const handleInputChange = (e) => {
        const { name, value, files } = e.target;
        setForm(prev => ({ ...prev, [name]: files ? files[0] : value }));
    };

    const handleUploadAndDetect = async (e) => {
        e.preventDefault();
        if (!form.file || !form.cameraId) return alert('Please provide a Camera ID and a video file.');
        if (!currentUser) return alert('You must be logged in.');

        setIsProcessing(true);
        setStatusText('Uploading video...');
        
        const formData = new FormData();
        formData.append('video', form.file);

        try {
            const res = await axios.post(`${BACKEND_URL}/detect-anomaly`, formData, {
                onUploadProgress: (progressEvent) => {
                    const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(percent);
                    if (percent === 100) setStatusText('Upload complete. Analyzing...');
                }
            });
            
            const { anomalies_detected, frame_urls } = res.data;
            setStatusText('Saving results to database...');

            const newCameraRef = push(dbRef(db, `users/${currentUser.uid}/cameras`));
            await set(newCameraRef, {
                cameraId: form.cameraId,
                location: form.location,
                anomaliesDetected: anomalies_detected > 0,
                anomalyFrames: frame_urls || [],
                timestamp: Date.now(),
            });

            alert(`Analysis complete! ${anomalies_detected} anomalies found.`);
            setForm({ cameraId: '', location: '', file: null });

        } catch (err) {
            console.error("Detection failed:", err);
            alert("An error occurred. Check the console and ensure your backend is running.");
        } finally {
            setIsProcessing(false);
            setUploadProgress(0);
            setStatusText('');
        }
    };

    const handleWebcamToggle = () => {
        if (!isStreaming) {
            navigator.mediaDevices.getUserMedia({ video: true })
                .then(stream => {
                    if (videoRef.current) videoRef.current.srcObject = stream;
                    setIsStreaming(true);
                })
                .catch(err => alert("Could not access webcam. Please ensure you have given permission."));
        } else {
            const stream = videoRef.current?.srcObject;
            if (stream) stream.getTracks().forEach(track => track.stop());
            if (videoRef.current) videoRef.current.srcObject = null;
            setIsStreaming(false);
        }
    };
    
    const handleDeleteCamera = async (cameraKey) => {
       if (!currentUser) return alert("You must be logged in.");
       if (window.confirm("Are you sure you want to permanently delete this camera?")) {
           const cameraRef = dbRef(db, `users/${currentUser.uid}/cameras/${cameraKey}`);
           await remove(cameraRef);
       }
    };

    const renderConfigForm = () => {
        if (!analysisType) return null;

        return (
            <div className="config-section" ref={configSectionRef}>
                <hr className="section-separator" />
                <div className="content-card">
                    <h3 className="card-title">
                        {analysisType === 'upload' && 'Upload Video for Analysis'}
                        {analysisType === 'rtmp' && 'Configure RTMP Stream (Coming Soon)'}
                        {analysisType === 'webcam' && 'Live Webcam Analysis'}
                    </h3>

                    {analysisType === 'upload' && (
                        <form onSubmit={handleUploadAndDetect} className="camera-form">
                            <div className="form-grid">
                               <div className="form-group">
                                    <label>Camera ID</label>
                                    <div className="input-group">
                                        <FiTag className="input-icon" />
                                        <input type="text" name="cameraId" placeholder="e.g., CAM-001" className="form-input" value={form.cameraId} onChange={handleInputChange} required />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Location Name</label>
                                    <div className="input-group">
                                        <FiMapPin className="input-icon" />
                                        <input type="text" name="location" placeholder="e.g., Main Entrance" className="form-input" value={form.location} onChange={handleInputChange} />
                                    </div>
                                </div>
                            </div>
                            <div className="form-group full-width">
                                <label>Video File</label>
                                <input type="file" name="file" accept="video/*" className="file-input" onChange={handleInputChange} required />
                            </div>
                            {isProcessing && (
                                <div className="progress-bar-container full-width">
                                    <div className="progress-bar">
                                        <div className="progress-fill" style={{ width: `${uploadProgress}%` }}></div>
                                    </div>
                                    <span className="progress-text">{statusText} ({uploadProgress}%)</span>
                                </div>
                            )}
                            <div className="form-actions full-width">
                                <button type="submit" className="action-button" disabled={isProcessing}>
                                    {isProcessing ? <><FiLoader className="spinner"/> Analyzing...</> : <><FiPlus/> Add & Analyze</>}
                                </button>
                            </div>
                        </form>
                    )}

                    {analysisType === 'webcam' && (
                        <div className="webcam-container">
                            <div className="webcam-feed">
                                <video ref={videoRef} autoPlay playsInline muted className="video-player"></video>
                                <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
                                {webcamStatus !== 'idle' && (
                                    <div className={`webcam-status-indicator ${webcamStatus}`}>
                                        {webcamStatus === 'normal' && <><FiCheckCircle /><span>NORMAL</span></>}
                                        {webcamStatus === 'anomaly' && <><FiAlertTriangle /><span>ANOMALY</span></>}
                                    </div>
                                )}
                            </div>
                            <button onClick={handleWebcamToggle} className={`action-button ${isStreaming ? 'stop' : 'start'}`}>
                                {isStreaming ? 'Stop Webcam' : 'Start Webcam'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="add-camera-container">
            <div className="page-header">
                <h1>Add New Camera</h1>
                <p>Choose an analysis method to configure your new security feed.</p>
            </div>
            <div className="analysis-type-section">
                <div className={`analysis-option ${analysisType === 'upload' ? 'active' : ''}`} onClick={() => setAnalysisType('upload')}>
                    <FiUploadCloud /> <h4>Upload Video</h4> <p>Analyze pre-recorded footage.</p>
                </div>
                <div className={`analysis-option ${analysisType === 'rtmp' ? 'active' : ''}`} onClick={() => setAnalysisType('rtmp')}>
                    <FiWifi /> <h4>RTMP Stream</h4> <p>Connect a live IP camera feed.</p>
                </div>
                <div className={`analysis-option ${analysisType === 'webcam' ? 'active' : ''}`} onClick={() => setAnalysisType('webcam')}>
                    <FiCamera /> <h4>Live Webcam</h4> <p>Use your device's camera.</p>
                </div>
            </div>
            {renderConfigForm()}
            <div className="uploaded-section">
                <h2 className="section-title">Deployed Cameras</h2>
                {uploadedCameras.length > 0 ? (
                    <div className="uploaded-grid">
                        {uploadedCameras.map((cam) => (
                            <div key={cam.key} className={`uploaded-card ${cam.anomaliesDetected ? 'alert' : 'normal'}`}>
                                <div className="card-header">
                                    <div className="card-camera-info">
                                        <FiVideo/>
                                        <h4>{cam.cameraId || 'Unnamed Camera'}</h4>
                                    </div>
                                    <button className="delete-button" onClick={() => handleDeleteCamera(cam.key)} title="Delete Camera">
                                        <FiTrash2 />
                                    </button>
                                </div>
                                <p className="camera-location"><FiMapPin size={12}/> {cam.location || 'No location'}</p>
                                <div className={`status-indicator ${cam.anomaliesDetected ? 'alert' : 'normal'}`}>
                                    {cam.anomaliesDetected ? 'Anomaly Detected' : 'All Clear'}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="empty-state">
                        <div className="empty-icon">📹</div>
                        <h3>No cameras have been deployed.</h3>
                        <p>Add your first camera above to begin monitoring.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
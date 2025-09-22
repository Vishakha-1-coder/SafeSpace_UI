import Lottie from "lottie-react";
import robotAnimation from '../assets/robot-animation.json'; // Adjust the path if needed
import './LoadingScreen.css';

export default function LoadingScreen() {
  return (
    <div className="loading-wrapper">
      <div className="lottie-container">
        <Lottie animationData={robotAnimation} loop={true} />
      </div>
      <div className="loading-text">
        <p>Calibrating AI... Securing dashboard...</p>
        <div className="loading-bar">
          <div className="loading-progress"></div>
        </div>
      </div>
    </div>
  );
}
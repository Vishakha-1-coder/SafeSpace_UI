import Lottie from "lottie-react";
import robotAnimation from '../assets/robot-animation.json'; // Use the same Lottie animation
import './PageLoader.css'; // We will create this file
import { motion } from 'framer-motion';

export default function PageLoader() {
  return (
    <motion.div 
      className="page-loader-wrapper"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="lottie-container">
        <Lottie animationData={robotAnimation} loop={true} />
      </div>
      <p className="loader-text">Analyzing Trajectory...</p>
    </motion.div>
  );
}
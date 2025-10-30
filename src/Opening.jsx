import React from "react";
import { useNavigate } from "react-router-dom";

export default function Opening() {
  const navigate = useNavigate();

  const handleStart = () => {
    navigate("/visualizer");
  };

  return (
    <div className="opening-container">
      <div className="text-layout">
        <h1 className="top-left">JSON</h1>
        <h1 className="center-text">TREE</h1>
        <h1 className="bottom-right">VISUALIZER</h1>
      </div>
      <button className="start-btn" onClick={handleStart}>
        Start Visualizing
      </button>

      <style>{`
        @import url("https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&display=swap");

        * {
          user-select: none;
          -webkit-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          outline: none;
          caret-color: transparent;
        }

        html, body {
          margin: 0;
          padding: 0;
          caret-color: transparent;
        }

        .opening-container {
          position: relative;
          width: 100%;
          height: 100vh;
          background: radial-gradient(circle at center, #000 60%, #020202 100%);
          color: white;
          font-family: "Orbitron", sans-serif;
          overflow: hidden;
          cursor: default;
        }

        .text-layout {
          position: absolute;
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          align-items: center;
          pointer-events: none;
        }

        /* Fade + slide-in animations */
        @keyframes fadeSlideIn {
          from {
            opacity: 0;
            transform: translateY(40px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .top-left {
          position: absolute;
          top: 10%;
          left: 12%;
          font-size: 6vw;
          font-weight: 900;
          letter-spacing: 2px;
          opacity: 0;
          animation: fadeSlideIn 1.2s ease forwards;
        }

        .center-text {
          position: absolute;
          top: 35%;
          left: 38%;
          font-size: 7vw;
          font-weight: 900;
          letter-spacing: 2px;
          opacity: 0;
          animation: fadeSlideIn 1.2s ease 0.4s forwards;
        }

        .bottom-right {
          position: absolute;
          bottom: 10%;
          right: 10%;
          font-size: 6vw;
          font-weight: 900;
          letter-spacing: 2px;
          opacity: 0;
          animation: fadeSlideIn 1.2s ease 0.8s forwards;
        }

        .start-btn {
          position: absolute;
          bottom: 60px;
          left: 50%;
          transform: translateX(-50%);
          background: #fff;
          color: #000;
          padding: 14px 50px;
          font-size: 1.3rem;
          font-weight: 800;
          border: none;
          border-radius: 30px;
          transition: all 0.25s ease;
          box-shadow: 0 0 15px rgba(255, 255, 255, 0.25);
          cursor: pointer;
          opacity: 0;
          animation: fadeSlideIn 1s ease 1.2s forwards;
        }

        .start-btn:hover {
          background: #ddd;
          transform: translateX(-50%) scale(1.05);
        }

        @media (max-width: 1024px) {
          .top-left {
            top: 20%;
            left: 8%;
            font-size: 9vw;
          }
          .center-text {
            top: 42%;
            left: 30%;
            font-size: 10vw;
          }
          .bottom-right {
            bottom: 8%;
            right: 8%;
            font-size: 9vw;
          }
          .start-btn {
            font-size: 1.1rem;
            padding: 12px 38px;
          }
        }

        @media (max-width: 600px) {
          .top-left {
            top: 18%;
            left: 6%;
            font-size: 11vw;
          }
          .center-text {
            top: 50%;
            left: 24%;
            font-size: 12vw;
          }
          .bottom-right {
            bottom: 12%;
            right: 6%;
            font-size: 11vw;
          }
          .start-btn {
            bottom: 40px;
            font-size: 1rem;
            padding: 10px 30px;
          }
        }
      `}</style>
    </div>
  );
}
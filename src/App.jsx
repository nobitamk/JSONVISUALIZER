import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Opening from "./Opening";
import Visualizer from "./TreeBuilder";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Opening />} />
        <Route path="/visualizer" element={<Visualizer />} />
      </Routes>
    </Router>
  );
}

// App.jsx  (single-file React component)
// Requires: react, react-dom, reactflow, dagre
// Install: npm i reactflow dagre

import React, { useCallback, useState, useRef, useEffect } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from "reactflow";
import "reactflow/dist/style.css";
import dagre from "dagre";

/* ---------- CONFIG ---------- */
const NODE_W = 180;
const NODE_H = 40;

/* ---------- DAGRE LAYOUT ---------- */
const getLayoutedElements = (nodes, edges) => {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB", nodesep: 60, ranksep: 80 });

  nodes.forEach((n) => g.setNode(n.id, { width: NODE_W, height: NODE_H }));
  edges.forEach((e) => g.setEdge(e.source, e.target));

  dagre.layout(g);

  const laid = nodes.map((n) => {
    const p = g.node(n.id);
    return {
      ...n,
      position: { x: p.x - NODE_W / 2, y: p.y - NODE_H / 2 },
      // keep style as-is
    };
  });

  return { nodes: laid, edges };
};

/* ---------- BUILD TREE (recursive) ---------- */
/*
  Node ids are built as path tokens separated by '.' starting with 'root'
  Example:
    root.user.address.street
  Array indexes are normal numeric tokens: root.items.0.name
*/
const buildTree = (data, parentId = null, path = "root") => {
  const nodes = [];
  const edges = [];

  const makeNode = (id, label, type, value = undefined) => ({
    id,
    data: { label, path: id, value, type },
    position: { x: 0, y: 0 },
    style: {
      background: type === "object" ? "#6366f1" : type === "array" ? "#10b981" : "#f59e0b",
      color: "#fff",
      borderRadius: 8,
      padding: "6px 10px",
      fontSize: 13,
      fontWeight: 600,
      boxShadow: "0 6px 18px rgba(2,6,23,0.5)",
      border: "2px solid transparent",
    },
    selectable: true,
  });

  if (data !== null && typeof data === "object") {
    const isArr = Array.isArray(data);
    const keys = isArr ? Object.keys(data) : Object.keys(data);
    // current node for parentId already created by caller usually
    for (let k of keys) {
      const token = isArr ? `${k}` : k;
      const childId = `${path}.${token}`;
      let childType;
      const child = data[k];

      if (child !== null && typeof child === "object") childType = Array.isArray(child) ? "array" : "object";
      else childType = "primitive";

      const label = childType === "primitive" ? `${token}: ${String(child)}` : (Array.isArray(child) ? `[${token}]` : token);

      nodes.push(makeNode(childId, label, childType, childType === "primitive" ? child : undefined));
      if (parentId) edges.push({ id: `${parentId}-${childId}`, source: parentId, target: childId });

      // recurse
      const built = buildTree(child, childId, childId);
      nodes.push(...built.nodes);
      edges.push(...built.edges);
    }
  } else {
    // primitive leaf (data is primitive), caller should have created a node for it in parent call.
    // We'll not create duplicates here.
  }

  return { nodes, edges };
};

/* ---------- UTILS: normalize search path ---------- */
const normalizePathInput = (input) => {
  // Accepts inputs like $.user.address.city OR user.address.city OR user.items[0].name
  // Convert to root.user.items.0.name
  if (!input) return null;
  let s = input.trim();
  if (s.startsWith("$.") || s.startsWith("root.")) {
    s = s.replace(/^\$\./, "").replace(/^root\./, "");
  }
  // convert [0] => .0
  s = s.replace(/\[(\d+)\]/g, ".$1");
  // remove leading/trailing dots
  s = s.replace(/^\.+|\.+$/g, "");
  if (!s) return null;
  return "root." + s;
};

/* ---------- SINGLE FILE COMPONENT ---------- */
export default function App() {
  /* states */
  const [jsonText, setJsonText] = useState("");
  const [message, setMessage] = useState("");
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [theme, setTheme] = useState("dark"); // dark / light
  const [searchText, setSearchText] = useState("");
  const [matchMsg, setMatchMsg] = useState("");
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, text: "" });
  const [copiedToast, setCopiedToast] = useState("");
  const [rfInstance, setRfInstance] = useState(null);
  const containerRef = useRef(null);

  /* sample JSON to prefill */
  const SAMPLE = `{
  "user": {
    "id": 101,
    "name": "Alice",
    "active": true,
    "address": {
      "city": "Bengaluru",
      "zip": "560001"
    }
  },
  "items": [
    { "id": "p1", "name": "Keyboard", "price": 29.99 },
    { "id": "p2", "name": "Mouse", "price": 19.5 }
  ],
  "meta": null
}`;

  /* Visualize Handler */
  const handleVisualize = useCallback(() => {
    setMessage("");
    setMatchMsg("");
    try {
      const parsed = JSON.parse(jsonText);
      // build tree nodes/edges (excluding root creation)
      const built = buildTree(parsed, "root", "root");
      const rootNode = {
        id: "root",
        data: { label: "root", path: "root", value: parsed, type: "object" },
        position: { x: 0, y: 0 },
        style: {
          background: "#7c3aed",
          color: "#fff",
          borderRadius: 8,
          padding: "6px 10px",
          fontSize: 13,
          fontWeight: 700,
          boxShadow: "0 0 18px rgba(124,58,237,0.45)",
          border: "2px solid transparent",
        },
      };

      const layout = getLayoutedElements([rootNode, ...built.nodes], built.edges);
      setNodes(layout.nodes);
      setEdges(layout.edges);
      setMessage("✅ Tree generated successfully!");
    } catch (e) {
      setMessage("❌ Invalid JSON — please fix input.");
      setNodes([]);
      setEdges([]);
    }
  }, [jsonText, setNodes, setEdges]);

  /* Clear / Reset */
  const handleClear = () => {
    setJsonText("");
    setMessage("");
    setMatchMsg("");
    setNodes([]);
    setEdges([]);
  };

  /* Load sample */
  const handleLoadSample = () => {
    setJsonText(SAMPLE);
    setMessage("");
    setMatchMsg("");
  };

  /* onInit for ReactFlow instance */
  const onInit = (instance) => {
    setRfInstance(instance);
  };

  /* Fit view helper */
  const handleFitView = () => {
    if (rfInstance) rfInstance.fitView({ padding: 0.1 });
  };

  /* Zoom helpers */
  const handleZoomIn = () => {
    if (rfInstance) rfInstance.zoomIn();
  };
  const handleZoomOut = () => {
    if (rfInstance) rfInstance.zoomOut();
  };

  /* Search logic */
  const handleSearch = () => {
    setMatchMsg("");
    const normalized = normalizePathInput(searchText);
    if (!normalized) {
      setMatchMsg("Enter a valid path (e.g. $.user.name or user.items[0].name)");
      return;
    }

    // find node
    const found = nodes.find((n) => n.id === normalized);
    if (found) {
      setMatchMsg("✅ Match found");
      // update nodes styles: highlight matched node
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === found.id) {
            return {
              ...n,
              style: { ...n.style, boxShadow: "0 0 18px rgba(250,204,21,0.9)", border: "2px solid #fbbf24" },
            };
          }
          // reset others
          return { ...n, style: { ...n.style, border: "2px solid transparent" } };
        })
      );

      // center view to node
      if (rfInstance) {
        const centerX = found.position.x + NODE_W / 2;
        const centerY = found.position.y + NODE_H / 2;
        // ReactFlow instance method setCenter may be not present in older versions — using setViewport
        try {
          rfInstance.setCenter(centerX, centerY, { duration: 800 });
        } catch {
          rfInstance.setViewport({ x: -centerX + window.innerWidth / 2, y: -centerY + 200, zoom: rfInstance.getZoom() ?? 1 });
        }
      }
    } else {
      setMatchMsg("❌ No match found");
      // reset highlights
      setNodes((nds) => nds.map((n) => ({ ...n, style: { ...n.style, border: "2px solid transparent" } })));
    }
  };

  /* Node hover & click handlers */
  const onNodeMouseEnter = (event, node) => {
    // show tooltip near cursor
    const x = event.clientX;
    const y = event.clientY;
    const value = node.data?.value;
    const prettyValue = typeof value === "object" ? JSON.stringify(value) : String(value ?? "");
    setTooltip({ visible: true, x: x + 12, y: y + 12, text: `${node.data?.path}\n${prettyValue}` });
  };
  const onNodeMouseMove = (event) => {
    if (tooltip.visible) setTooltip((t) => ({ ...t, x: event.clientX + 12, y: event.clientY + 12 }));
  };
  const onNodeMouseLeave = () => {
    setTooltip({ visible: false, x: 0, y: 0, text: "" });
  };

  const onNodeClick = async (event, node) => {
    // copy node.path to clipboard
    try {
      await navigator.clipboard.writeText(node.data?.path || "");
      setCopiedToast(`Path copied: ${node.data?.path}`);
      setTimeout(() => setCopiedToast(""), 1800);
    } catch {
      setCopiedToast("Copy failed");
      setTimeout(() => setCopiedToast(""), 1200);
    }
  };

  /* Download JSON (tree structure) */
  const handleDownloadJSON = () => {
    const tree = { nodes, edges };
    const blob = new Blob([JSON.stringify(tree, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "json-tree.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  /* Light / Dark theme effect (simple) */
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.style.setProperty("--bg1", "#0f172a");
      document.documentElement.style.setProperty("--bg2", "#0b1220");
      document.documentElement.style.setProperty("--card", "rgba(255,255,255,0.03)");
      document.documentElement.style.setProperty("--text", "#e6eef8");
    } else {
      document.documentElement.style.setProperty("--bg1", "#f8fafc");
      document.documentElement.style.setProperty("--bg2", "#eef2ff");
      document.documentElement.style.setProperty("--card", "rgba(2,6,23,0.03)");
      document.documentElement.style.setProperty("--text", "#0b1220");
    }
  }, [theme]);

  /* small helper - reset highlights when nodes change */
  useEffect(() => {
    // When nodes set programmatically (visualize), reset borders
    setNodes((nds) => nds.map((n) => ({ ...n, style: { ...n.style, border: "2px solid transparent" } })));
  }, [setNodes]);

  /* -------------------- RENDER -------------------- */
  return (
    <>
      {/* Inline global styles for single-file delivery */}
      <style>{`
        :root{
          --bg1: #0f172a;
          --bg2: #0b1220;
          --card: rgba(255,255,255,0.03);
          --text: #e6eef8;
          --accent: #7c3aed;
        }
        *{box-sizing:border-box}
        body,html,#root{height:100%}
        .app {
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial;
          min-height:100vh;
          display:flex;
          flex-direction:column;
          background: linear-gradient(135deg, var(--bg1), var(--bg2));
          color: var(--text);
        }
        .topbar {
          display:flex;
          align-items:center;
          justify-content:space-between;
          padding: 14px 20px;
          border-bottom: 1px solid rgba(255,255,255,0.04);
          gap:12px;
        }
        .title {
          font-weight:800;
          font-size:18px;
          display:flex;
          align-items:center;
          gap:10px;
          letter-spacing: 0.6px;
        }
        .controls {
          display:flex;
          gap:8px;
          align-items:center;
        }
        .btn {
          background: linear-gradient(90deg, #7c3aed, #4f46e5);
          border: none;
          color: white;
          padding: 8px 12px;
          border-radius: 10px;
          cursor: pointer;
          font-weight:700;
          box-shadow: 0 6px 18px rgba(79,70,229,0.25);
        }
        .btn.secondary {
          background: transparent;
          border: 1px solid rgba(255,255,255,0.06);
          color: var(--text);
          padding: 8px 12px;
          font-weight:600;
        }
        .layout {
          display: grid;
          grid-template-columns: 360px 1fr;
          gap: 16px;
          padding: 16px;
          height: calc(100vh - 64px);
        }
        .panel {
          background: var(--card);
          border-radius: 12px;
          padding: 12px;
          display:flex;
          flex-direction:column;
          gap:10px;
        }
        .input-area textarea {
          width:100%;
          min-height: 260px;
          background: transparent;
          color: var(--text);
          border: 1px solid rgba(255,255,255,0.06);
          padding: 12px;
          border-radius: 8px;
          resize: vertical;
          font-family: monospace;
        }
        .small-row { display:flex; gap:8px; align-items:center; }
        .search-input {
          width:100%;
          padding:8px 10px;
          border-radius:8px;
          border:1px solid rgba(255,255,255,0.06);
          background: transparent;
          color: var(--text);
        }
        .msg { font-size:13px; color:#9ca3af; }
        .flow-panel {
          background: linear-gradient(180deg, rgba(255,255,255,0.02), transparent);
          border-radius:12px;
          overflow:hidden;
          position:relative;
        }
        .tooltip {
          position:fixed;
          background:#0b1220;
          color:#dbeafe;
          padding:8px 10px;
          border-radius:8px;
          font-size:12px;
          white-space: pre-wrap;
          z-index:9999;
          box-shadow: 0 8px 30px rgba(2,6,23,0.6);
          border: 1px solid rgba(255,255,255,0.04);
        }
        .toast {
          position:fixed;
          right: 18px;
          bottom: 18px;
          background: rgba(0,0,0,0.6);
          color: #fff;
          padding: 10px 14px;
          border-radius: 10px;
          font-weight:700;
          z-index:9999;
        }

        /* Responsive */
        @media (max-width: 920px) {
          .layout { grid-template-columns: 1fr; height: auto; padding-bottom: 120px; }
          .input-area textarea { min-height:180px; }
        }
      `}</style>

      <div className="app">
        <div className="topbar">
          <div className="title">
            <span style={{ fontSize: 20 }}>🌳</span>
            <div>
              <div style={{ fontSize: 16 }}>JSON Tree Visualizer</div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>React Flow · Dagre · Clean UI</div>
            </div>
          </div>

          <div className="controls">
            <button
              className="btn secondary"
              title="Zoom In"
              onClick={handleZoomIn}
            >
              ➕
            </button>
            <button
              className="btn secondary"
              title="Zoom Out"
              onClick={handleZoomOut}
            >
              ➖
            </button>
            <button className="btn secondary" title="Fit view" onClick={handleFitView}>
              ◻
            </button>

            <button
              className="btn secondary"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              title="Toggle theme"
            >
              {theme === "dark" ? "🌙" : "🌤"}
            </button>

            <button className="btn" onClick={() => { handleLoadSample(); setMessage(""); }}>
              Load Sample
            </button>
            <button
              className="btn"
              onClick={() => { handleClear(); }}
              title="Clear json & tree"
            >
              Clear
            </button>

            <button className="btn" onClick={handleDownloadJSON} title="Download tree JSON">
              Download JSON
            </button>
          </div>
        </div>

        <div className="layout">
          {/* Left panel - input / search / actions */}
          <div className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong>Input JSON</strong>
              <span style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>Paste & Visualize</span>
            </div>

            <div className="input-area">
              <textarea
                placeholder="// paste JSON here or click Load Sample"
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn"
                onClick={() => {
                  handleVisualize();
                }}
              >
                Visualize Tree
              </button>

              <button
                className="btn secondary"
                onClick={() => {
                  try {
                    const pretty = JSON.stringify(JSON.parse(jsonText || "{}"), null, 2);
                    setJsonText(pretty);
                    setMessage("Formatted JSON");
                  } catch {
                    setMessage("Invalid JSON to format");
                  }
                }}
              >
                Format JSON
              </button>
            </div>

            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 13, marginBottom: 6 }}>Search by path</div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="search-input"
                  placeholder='e.g. $.user.address.city  or items[0].name'
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
                />
                <button className="btn" onClick={handleSearch}>Search</button>
              </div>
              <div style={{ marginTop: 6 }} className="msg">{matchMsg || message}</div>
            </div>

            <div style={{ marginTop: "auto", display: "flex", gap: 8, alignItems: "center" }}>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.6)" }}>Tip:</div>
              <div style={{ fontSize: 13 }}>Click a node to copy its path • Hover to view details</div>
            </div>
          </div>

          {/* Right panel - flow */}
          <div className="flow-panel panel" ref={containerRef}>
            <div style={{ position: "absolute", top: 12, left: 12, zIndex: 50 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn secondary" onClick={handleFitView}>Fit</button>
                <button className="btn secondary" onClick={handleZoomIn}>+</button>
                <button className="btn secondary" onClick={handleZoomOut}>-</button>
              </div>
            </div>

            <div style={{ width: "100%", height: "100%", minHeight: 420 }}>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onInit={onInit}
                onNodeMouseEnter={onNodeMouseEnter}
                onNodeMouseMove={onNodeMouseMove}
                onNodeMouseLeave={onNodeMouseLeave}
                onNodeClick={onNodeClick}
                fitView
                attributionPosition="bottom-left"
                style={{ background: theme === "dark" ? "linear-gradient(180deg,#071128, #07121b)" : "#fff" }}
              >
                <MiniMap
                  nodeColor={(n) => (n.data?.type === "array" ? "#10b981" : n.data?.type === "object" ? "#6366f1" : "#f59e0b")}
                />
                <Controls />
                <Background color={theme === "dark" ? "#172554" : "#e5e7eb"} gap={16} />
              </ReactFlow>
            </div>
          </div>
        </div>

        {/* Tooltip */}
        {tooltip.visible && (
          <div className="tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
            {tooltip.text}
          </div>
        )}

        {/* copied toast */}
        {copiedToast && <div className="toast">{copiedToast}</div>}
      </div>
    </>
  );
}

console.log("Node.js version:", process.version);
require("dotenv").config();

// Optimized imports - organize by category
const msgpack = require("msgpack-lite");
const express = require("express");
const http = require("http");
const WebSocket = require("ws");

// Game modules
const NTimer = require("./timer");
const PM = require("./player");
const SLITHER = require("./worlds/slither-io");

// Configuration constants
const CONFIG = {
  PEM_FILE: "/opt/bitnami/nginx/conf/game.iceturtlestudios.com.key",
  CERT_FILE: "/opt/bitnami/nginx/conf/game.iceturtlestudios.com.crt",
  DEFAULT_PORT: 3000,
  MAX_MESSAGE_SIZE: 50,
  PING_INTERVAL: 30000,
  WORLD_SIZE: 10000,
  WORLD_TYPE: 0
};

// Performance monitoring constants
const PERFORMANCE = {
  NS_TO_MS: 1000000,
  LOG_INTERVAL: 1000 // 1 second
};

// Global game state - optimized with proper initialization
let gameState = {
  timer: null,
  playerManager: null,
  world: null,
  performance: {
    processTime: 0,
    sendTime: 0
  }
};

// Initialize server components
const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Message handling optimization
const messageHandlers = {
  input: (playerManager, ws, data) => {
    if (Array.isArray(data.d) && data.d.length >= 3) {
      playerManager.Input(
        ws,
        parseInt(data.d[0]),
        parseInt(data.d[1]),
        parseInt(data.d[2])
      );
    }
  },
  
  ping: (ws, data) => {
    try {
      ws.send(msgpack.encode({ 
        type: "pong", 
        timestamp: data.timestamp || Date.now() 
      }));
    } catch (error) {
      console.log("Failed to send pong:", error.message);
    }
  }
};

// Optimized heartbeat function
function heartbeat() {
  this.isAlive = true;
}

// Optimized WebSocket message handler
function handleMessage(ws, data) {
  try {
    if (data.length > CONFIG.MAX_MESSAGE_SIZE) {
      return;
    }
    
    const parsedData = JSON.parse(data);
    const handler = messageHandlers[parsedData.type];
    
    if (handler) {
      if (parsedData.type === "input") {
        handler(gameState.playerManager, ws, parsedData);
      } else {
        handler(ws, parsedData);
      }
    }
  } catch (error) {
    console.log("Message parsing error:", error.message);
  }
}

// Optimized WebSocket connection handler
function handleConnection(ws) {
  console.log("Client connected");
  gameState.playerManager.Create(ws, "", 0, 0, 0);

  ws.isAlive = true;
  ws.on("pong", heartbeat);
  ws.on("message", (data) => handleMessage(ws, data));
  ws.on("close", () => {
    console.log("Client disconnected");
    gameState.playerManager.Remove(ws);
  });
}

// Optimized ping function with better error handling
function pingClients() {
  const clients = Array.from(wss.clients); // Convert Set to Array for better iteration
  
  clients.forEach(ws => {
    if (!ws.isAlive) {
      gameState.playerManager.Remove(ws);
      ws.terminate();
      return;
    }
    
    ws.isAlive = false;
    try {
      ws.ping();
    } catch (error) {
      console.log("Failed to ping client:", error.message);
      ws.terminate();
    }
  });
}

// Optimized initialization function
async function initializeServer() {
  // Initialize game world
  if (CONFIG.WORLD_TYPE === 0) {
    gameState.world = new SLITHER("Slither", CONFIG.WORLD_SIZE, CONFIG.WORLD_SIZE);
  }

  if (!gameState.world) {
    console.log("NO WORLD STARTED!");
    return;
  }

  // Setup Express routes
  app.get("/", (req, res) => {
    res.send("Game Server!");
  });

  // Initialize game systems
  gameState.timer = new NTimer(processGameLoop, updatePlayers, logPerformance, handlePeriodic3, handlePeriodic4);
  gameState.playerManager = new PM(gameState.world);

  // Setup WebSocket connections
  wss.on("connection", handleConnection);

  // Start server
  const PORT = process.env.PORT || CONFIG.DEFAULT_PORT;
  server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });

  // Setup ping interval with optimized function
  setInterval(pingClients, CONFIG.PING_INTERVAL);
}
// Optimized performance monitoring functions
async function processGameLoop(dt) {
  if (!gameState.world) return;
  
  const hrstart = process.hrtime();
  gameState.world.Process(dt);
  const hrend = process.hrtime(hrstart);
  
  gameState.performance.processTime = hrend[1] / PERFORMANCE.NS_TO_MS;
}

async function updatePlayers(dt) {
  if (!gameState.world || !gameState.playerManager) return;
  
  const hrstart = process.hrtime();
  gameState.playerManager.UpdatePlayers();
  const hrend = process.hrtime(hrstart);
  
  gameState.performance.sendTime = hrend[1] / PERFORMANCE.NS_TO_MS;
}

async function logPerformance(dt) {
  if (!gameState.world) return;
  
  const units = Object.keys(gameState.world.CD.GetAllObjs("unit")).length;
  const food = Object.keys(gameState.world.CD.GetAllObjs("dynamic")).length;
  
  console.log(
    `Ptime: ${gameState.performance.processTime.toFixed(2)}ms ` +
    `SendTime: ${gameState.performance.sendTime.toFixed(2)}ms ` +
    `Food: ${food} Circles: ${units}`
  );
}

async function handlePeriodic3(dt) {
  // 30-second periodic tasks
  // Reserved for future optimizations
}

async function handlePeriodic4(dt) {
  // 1-minute periodic tasks  
  // Reserved for future optimizations
}

// Optimized server startup
initializeServer().catch(error => {
  console.error("Failed to initialize server:", error);
  process.exit(1);
});

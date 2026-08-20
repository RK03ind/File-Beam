const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

// Initialize the HTTP server
const server = http.createServer(app);

// Initialize Socket.io and configure CORS for the frontend
const io = new Server(server, {
  cors: {
    origin: "*", // During development, allow all origins. We will restrict this later.
    methods: ["GET", "POST"],
  },
});

// Listen for new client connections
io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // 1. Handle Room Joining
  socket.on("join-room", (roomId) => {
    if (typeof roomId !== "string" || roomId.trim() === "") {
      return;
    }

    const totalUsers = io.of("/").adapter.rooms.get(roomId)?.size || 0;
    if (totalUsers == 2) {
      socket.emit("room-full");
      return;
    }

    socket.join(roomId);
    console.log(`User ${socket.id} joined room ${roomId}`);
    console.log(`Total users in room ${roomId}: ${totalUsers}`);

    // Alert other users in the room that a new peer has arrived
    socket.to(roomId).emit("user-joined", socket.id);
  });

  // 2. Relay WebRTC Offer
  socket.on("offer", (data) => {
    // Pass the offer only to the specific room
    socket.to(data.roomId).emit("offer", {
      offer: data.offer,
      sender: socket.id,
    });
  });

  // 3. Relay WebRTC Answer
  socket.on("answer", (data) => {
    // Pass the answer back
    socket.to(data.roomId).emit("answer", {
      answer: data.answer,
      sender: socket.id,
    });
  });

  // 4. Exchange ICE Candidates (Network Paths)
  socket.on("ice-candidate", (data) => {
    socket.to(data.roomId).emit("ice-candidate", {
      candidate: data.candidate,
      sender: socket.id,
    });
  });

  socket.on("disconnecting", () => {
    for (const room of socket.rooms) {
      if (room !== socket.id) {
        // Instantly tell everyone else in the room that this user is gone
        socket.to(room).emit("peer-left", socket.id);
      }
    }
  });

  // Handle Disconnection
  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);
    // In the frontend, we'll listen for this to close broken WebRTC connections
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Signaling server running on port ${PORT}`);
});

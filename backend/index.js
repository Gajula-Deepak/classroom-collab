const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const app = express();
app.use(cors());
app.use(express.json());

// Create HTTP server
const server = http.createServer(app);

// Setup Socket.IO
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Store room data in memory
const rooms = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Join a room
  socket.on("join_room", (roomId) => {
    socket.join(roomId);

    if (!rooms[roomId]) {
      rooms[roomId] = {
        notes: "",
        chat: [],
        polls: []
      };
    }

    // Send current room state
    socket.emit("room_state", rooms[roomId]);

    console.log(`User ${socket.id} joined room ${roomId}`);
  });

  // Shared Notes Update
  socket.on("update_notes", ({ roomId, notes }) => {
    rooms[roomId].notes = notes;
    socket.to(roomId).emit("notes_updated", notes);
  });

  // Chat Message
  socket.on("send_message", ({ roomId, message }) => {
    const chatMsg = {
      sender: socket.id,
      text: message,
      timestamp: new Date()
    };

    rooms[roomId].chat.push(chatMsg);

    io.to(roomId).emit("new_message", chatMsg);
  });

  // Poll creation
  socket.on("create_poll", ({ roomId, question, options }) => {
    const poll = {
      id: Date.now(),
      question,
      options: options.map((o) => ({ text: o, votes: 0 }))
    };

    rooms[roomId].polls.push(poll);
    io.to(roomId).emit("poll_created", poll);
  });

  // Poll vote
  socket.on("vote_poll", ({ roomId, pollId, optionIndex }) => {
    const poll = rooms[roomId].polls.find(p => p.id === pollId);
    if (poll) {
      poll.options[optionIndex].votes++;
      io.to(roomId).emit("poll_updated", poll);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

// Export session data
app.get("/export/:roomId", (req, res) => {
  const { roomId } = req.params;
  res.json(rooms[roomId] || {});
});

// Start server
const PORT = 4001;
server.listen(PORT, () => {
  console.log(`Real-time backend running on http://localhost:${PORT}`);
});
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

io.on("connection", (socket) => {
  socket.on("join", ({ room, name }) => {
    if (!room || room.length < 4) return;

    socket.data.name = (name || "Anon").slice(0, 30);
    socket.join(room);

    io.to(room).emit("system", `${socket.data.name} вошёл(ла) в чат`);
  });

  socket.on("chat message", ({ room, text }) => {
    if (!room || !text) return;
    const msg = String(text).slice(0, 1000);

    io.to(room).emit("chat message", {
      name: socket.data.name || "Anon",
      text: msg,
    });
  });

  // WebRTC signaling (для звонка)
  socket.on("webrtc:offer", ({ room, offer }) => {
    socket.to(room).emit("webrtc:offer", { from: socket.id, offer });
  });

  socket.on("webrtc:answer", ({ to, answer }) => {
    io.to(to).emit("webrtc:answer", { from: socket.id, answer });
  });

  socket.on("webrtc:ice", ({ to, candidate }) => {
    io.to(to).emit("webrtc:ice", { from: socket.id, candidate });
  });

  socket.on("disconnecting", () => {
    for (const room of socket.rooms) {
      if (room !== socket.id) {
        io.to(room).emit("system", `${socket.data.name || "Anon"} вышел(ла)`);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => console.log("listening on *:" + PORT));


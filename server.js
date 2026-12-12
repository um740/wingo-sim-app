const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const INVITE_CODE = "584236815616";
const INVITE_URL = "https://www.tashanwin8.com/#/register?invitationCode=584236815616";

app.use(express.static(path.join(__dirname, "public")));

function buildPeriodId(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const minutesSinceMidnight = date.getHours() * 60 + date.getMinutes() + 1;
  return `${yyyy}${mm}${dd}1000${String(minutesSinceMidnight).padStart(4, "0")}`;
}

function generateSignal() {
  const colors = ["GREEN", "RED", "VIOLET"];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const size = Math.random() > 0.5 ? "BIG" : "SMALL";
  const confidence = Math.floor(82 + Math.random() * 15);
  return { color, size, confidence };
}

function generateOutcome() {
  const num = Math.floor(Math.random() * 10);
  const color = num % 2 === 0 ? "RED" : "GREEN";
  const size = num >= 5 ? "BIG" : "SMALL";
  return { number: num, color, size };
}

let currentPeriod = buildPeriodId();
let timeLeft = 60 - new Date().getSeconds();
if (timeLeft <= 0) timeLeft = 60;

let activeSignal = generateSignal();
let history = Array.from({ length: 6 }, (_, idx) => {
  const outcome = generateOutcome();
  return {
    period: String(Number(currentPeriod) - (idx + 1)),
    ...outcome
  };
});

io.on("connection", (socket) => {
  socket.emit("stateSync", {
    period: currentPeriod,
    timeLeft,
    signal: activeSignal,
    history,
    inviteCode: INVITE_CODE,
    inviteUrl: INVITE_URL
  });

  socket.on("registerInviteUser", (payload = {}) => {
    socket.emit("inviteRegistered", {
      username: payload.username || "Member",
      inviteCode: INVITE_CODE,
      inviteUrl: INVITE_URL
    });
  });
});

setInterval(() => {
  timeLeft -= 1;

  if (timeLeft <= 0) {
    const completedOutcome = generateOutcome();
    history.unshift({
      period: currentPeriod,
      ...completedOutcome
    });
    history = history.slice(0, 12);

    currentPeriod = buildPeriodId();
    timeLeft = 60;
    activeSignal = generateSignal();

    io.emit("newRound", {
      period: currentPeriod,
      signal: activeSignal,
      history
    });
  }

  io.emit("tick", {
    timeLeft,
    period: currentPeriod
  });
}, 1000);

server.listen(PORT, () => {
  console.log(`WinGo 1 Min server running on port ${PORT}`);
});

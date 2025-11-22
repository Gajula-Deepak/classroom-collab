import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const socket = io("http://localhost:4001"); // backend URL

function App() {
  const [roomId, setRoomId] = useState("room-1");
  const [joined, setJoined] = useState(false);

  const [notes, setNotes] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([]);

  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [polls, setPolls] = useState([]);

  // Setup socket listeners once
  useEffect(() => {
    socket.on("room_state", (roomState) => {
      setNotes(roomState.notes || "");
      setChatMessages(roomState.chat || []);
      setPolls(roomState.polls || []);
    });

    socket.on("notes_updated", (newNotes) => {
      setNotes(newNotes);
    });

    socket.on("new_message", (msg) => {
      setChatMessages((prev) => [...prev, msg]);
    });

    socket.on("poll_created", (poll) => {
      setPolls((prev) => [...prev, poll]);
    });

    socket.on("poll_updated", (updatedPoll) => {
      setPolls((prev) =>
        prev.map((p) => (p.id === updatedPoll.id ? updatedPoll : p))
      );
    });

    return () => {
      socket.off("room_state");
      socket.off("notes_updated");
      socket.off("new_message");
      socket.off("poll_created");
      socket.off("poll_updated");
    };
  }, []);

  const handleJoinRoom = () => {
    if (!roomId.trim()) return;
    socket.emit("join_room", roomId.trim());
    setJoined(true);
  };

  const handleNotesChange = (e) => {
    const value = e.target.value;
    setNotes(value);
    if (joined) {
      socket.emit("update_notes", { roomId, notes: value });
    }
  };

  const handleSendMessage = () => {
    if (!chatInput.trim() || !joined) return;
    socket.emit("send_message", { roomId, message: chatInput.trim() });
    setChatInput("");
  };

  const handleCreatePoll = () => {
    const options = pollOptions.filter((o) => o.trim() !== "");
    if (!pollQuestion.trim() || options.length < 2 || !joined) return;

    socket.emit("create_poll", {
      roomId,
      question: pollQuestion.trim(),
      options,
    });

    setPollQuestion("");
    setPollOptions(["", ""]);
  };

  const handleVote = (pollId, optionIndex) => {
    if (!joined) return;
    socket.emit("vote_poll", { roomId, pollId, optionIndex });
  };

  const handleOptionChange = (index, value) => {
    const updated = [...pollOptions];
    updated[index] = value;
    setPollOptions(updated);
  };

  const addOptionField = () => {
    setPollOptions((prev) => [...prev, ""]);
  };

  return (
    <div style={{ fontFamily: "sans-serif", padding: "1.5rem" }}>
      <h1>Live Classroom Collaboration</h1>

      {/* Room join section */}
      <div
        style={{
          marginBottom: "1rem",
          padding: "0.75rem",
          border: "1px solid #ddd",
          borderRadius: "8px",
          maxWidth: "400px",
        }}
      >
        <label>
          Room ID:&nbsp;
          <input
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            style={{ padding: "0.25rem" }}
          />
        </label>
        <button
          onClick={handleJoinRoom}
          style={{ marginLeft: "0.5rem", padding: "0.25rem 0.75rem" }}
        >
          {joined ? "Rejoin" : "Join Room"}
        </button>
        <div style={{ marginTop: "0.5rem", fontSize: "0.9rem" }}>
          Status:{" "}
          <strong style={{ color: joined ? "green" : "red" }}>
            {joined ? "Joined" : "Not joined"}
          </strong>
        </div>
      </div>

      {/* Export button */}
      <button
        onClick={() =>
          window.open(`http://localhost:4001/export/${roomId}`, "_blank")
        }
        style={{
          padding: "0.5rem 1rem",
          marginBottom: "1.5rem",
          borderRadius: "6px",
          background: "#4a90e2",
          color: "white",
          border: "none",
          cursor: "pointer",
        }}
      >
        Export Session
      </button>

      <div style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
        {/* Shared Notes */}
        <div style={{ flex: 2 }}>
          <h2>Shared Notes</h2>
          <textarea
            value={notes}
            onChange={handleNotesChange}
            rows={15}
            style={{ width: "100%", padding: "0.5rem" }}
            placeholder={
              joined
                ? "Type notes here, all users in the room see this in real time..."
                : "Join a room first..."
            }
          />
        </div>

        {/* Chat + Polls */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* Chat */}
          <div
            style={{
              border: "1px solid #ddd",
              borderRadius: "8px",
              padding: "0.5rem",
              maxHeight: "260px",
              overflowY: "auto",
            }}
          >
            <h3>Chat</h3>
            <div style={{ maxHeight: "170px", overflowY: "auto", marginBottom: "0.5rem" }}>
              {chatMessages.length === 0 && (
                <div style={{ fontSize: "0.9rem", color: "#666" }}>
                  No messages yet.
                </div>
              )}
              {chatMessages.map((m, idx) => (
                <div key={idx} style={{ marginBottom: "0.25rem" }}>
                  <strong>{m.sender.slice(0, 5)}:</strong> {m.text}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: "0.25rem" }}>
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                style={{ flex: 1, padding: "0.25rem" }}
              />
              <button onClick={handleSendMessage}>Send</button>
            </div>
          </div>

          {/* Polls */}
          <div
            style={{
              border: "1px solid #ddd",
              borderRadius: "8px",
              padding: "0.5rem",
            }}
          >
            <h3>Polls</h3>

            {/* Create Poll */}
            <div style={{ marginBottom: "0.5rem" }}>
              <input
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="Poll question"
                style={{ width: "100%", padding: "0.25rem", marginBottom: "0.25rem" }}
              />
              {pollOptions.map((opt, idx) => (
                <input
                  key={idx}
                  value={opt}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  placeholder={`Option ${idx + 1}`}
                  style={{ width: "100%", padding: "0.25rem", marginBottom: "0.25rem" }}
                />
              ))}
              <button onClick={addOptionField} style={{ marginRight: "0.25rem" }}>
                + Add Option
              </button>
              <button onClick={handleCreatePoll}>Create Poll</button>
            </div>

            {/* Existing Polls */}
            <div>
              {polls.length === 0 && (
                <div style={{ fontSize: "0.9rem", color: "#666" }}>
                  No polls yet.
                </div>
              )}
              {polls.map((poll) => (
                <div
                  key={poll.id}
                  style={{
                    borderTop: "1px solid #eee",
                    paddingTop: "0.25rem",
                    marginTop: "0.25rem",
                  }}
                >
                  <div style={{ fontWeight: "bold" }}>{poll.question}</div>
                  {poll.options.map((opt, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginTop: "0.25rem",
                      }}
                    >
                      <span>
                        {opt.text} — {opt.votes} votes
                      </span>
                      <button onClick={() => handleVote(poll.id, idx)}>Vote</button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default App;
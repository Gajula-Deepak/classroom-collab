Live Classroom Collaboration Platform
A real-time collaboration tool that supports:
	•	Shared notes
	•	Real-time chat
	•	Live polls
	•	Multi-user rooms
	•	Export session summary
	•	Low-latency WebSocket-based sync

Backend
	•	Node.js
	•	Express
	•	Socket.IO
	•	CORS

Frontend
	•	React (Vite)
	•	Socket.IO Client
	•	Axios

Backend Setup
cd backend
npm install
node index.js

Backend runs at: http://localhost:4001

Frontend Setup
cd frontend
npm install
npm run dev

Frontend runs at: http://localhost:5173

Download all room data: GET /export/:roomId
Returns:
	•	Notes
	•	Chat messages
	•	Polls + votes

![Dashboard](Classroom.png)



Author

Deepak Gajula
GitHub: https://github.com/Gajula-Deepak
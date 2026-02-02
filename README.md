# DHN Chat Backend Server

WebSocket backend server for real-time chat communication between DHN admin and all registered clinics.

## Features

- ✅ **Real-time Communication** - Socket.io WebSocket server
- ✅ **MongoDB Integration** - Persistent message storage
- ✅ **Multi-Clinic Support** - Handle multiple clinic connections
- ✅ **REST API** - Fallback endpoints for message history
- ✅ **Session Management** - Track online/offline status
- ✅ **Unread Counts** - Track unread messages per clinic
- ✅ **Typing Indicators** - Real-time typing status
- ✅ **Message Status** - Sent, delivered, read tracking

## Tech Stack

- **Node.js** + **Express** - HTTP server
- **Socket.io** - WebSocket communication
- **MongoDB** + **Mongoose** - Database
- **Helmet** - Security headers
- **Morgan** - Request logging
- **CORS** - Cross-origin support

## Installation

```bash
# Install dependencies
npm install

# Start server
npm start

# Development mode (with auto-reload)
npm run dev
```

## Environment Variables

Create a `.env` file in the root directory:

```bash
# Server
PORT=3001
NODE_ENV=development

# MongoDB
MONGO_URI=mongodb+srv://cloudoplus2023_db_user:cloudoplus@cluster0.rnzwjys.mongodb.net/publicUserAppointmentBooking

# CORS Origins (comma-separated)
CORS_ORIGIN=http://localhost:5174,http://localhost:5173

# JWT Secret (optional)
JWT_SECRET=your_secret_key
```

## Database Collections

### Existing Collection
- `clinicregisterations` - Clinic information (read-only)

### New Collections (Auto-created)
- `chatmessages` - All chat messages
- `chatsessions` - Active chat sessions and metadata

## API Endpoints

### Chat Endpoints
- `GET /api/chat/messages/:clinicId` - Get message history
- `POST /api/chat/messages` - Send message (REST fallback)
- `PUT /api/chat/messages/:messageId/status` - Update message status

### Admin Endpoints
- `GET /api/admin/clinics` - Get all clinics with sessions
- `GET /api/admin/messages/:clinicId` - Get clinic messages
- `GET /api/admin/stats` - Get chat statistics

### Health Check
- `GET /health` - Server health status

## WebSocket Events

### Clinic → Server
```javascript
// Connection
socket.auth = {
  userType: 'clinic',
  clinicId: 'DHN-C-0006',
  userName: 'Sai Dental'
}

// Events
socket.emit('message:send', { message, senderName, clinicName })
socket.emit('typing:start')
socket.emit('typing:stop')
socket.emit('message:read', { messageId })
```

### DHN Admin → Server
```javascript
// Connection
socket.auth = {
  userType: 'dhn_admin',
  adminId: 'admin_1',
  adminName: 'DHN Support'
}

// Events
socket.emit('message:send', { clinicId, message, senderName })
socket.emit('typing:start', { clinicId })
socket.emit('typing:stop', { clinicId })
socket.emit('message:read', { clinicId })
```

### Server → Clients
```javascript
// To Clinic
socket.on('message:received', (message) => {})
socket.on('message:status', ({ messageId, status }) => {})
socket.on('typing:start', ({ senderName }) => {})
socket.on('typing:stop', () => {})

// To Admin
socket.on('clinic:list', (clinics) => {})
socket.on('message:received', ({ clinicId, message }) => {})
socket.on('clinic:online', ({ clinicId, clinicName }) => {})
socket.on('clinic:offline', ({ clinicId, clinicName }) => {})
socket.on('typing:start', ({ clinicId }) => {})
socket.on('typing:stop', ({ clinicId }) => {})
```

## Project Structure

```
dhn-chat-backend/
├── src/
│   ├── config/
│   │   └── database.js          # MongoDB connection
│   ├── models/
│   │   ├── ChatMessage.js       # Message schema
│   │   └── ChatSession.js       # Session schema
│   ├── controllers/
│   │   ├── chatController.js    # Chat logic
│   │   └── clinicController.js  # Clinic logic
│   ├── socket/
│   │   └── chatHandler.js       # Socket.io handlers
│   ├── routes/
│   │   ├── chatRoutes.js        # Chat API routes
│   │   └── clinicRoutes.js      # Clinic API routes
│   └── server.js                # Main server
├── .env
├── package.json
└── README.md
```

## Running the Server

```bash
# Production
npm start

# Development (auto-reload on changes)
npm run dev
```

Server will start on `http://localhost:3001`

## Testing

### Test with curl
```bash
# Health check
curl http://localhost:3001/health

# Get all clinics
curl http://localhost:3001/api/admin/clinics

# Get messages for a clinic
curl http://localhost:3001/api/chat/messages/DHN-C-0006
```

### Test with Socket.io Client
```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3001', {
  auth: {
    userType: 'clinic',
    clinicId: 'DHN-C-0006',
    userName: 'Sai Dental'
  }
});

socket.on('connect', () => {
  console.log('Connected!');
  socket.emit('message:send', {
    message: 'Hello from Sai Dental',
    senderName: 'Receptionist',
    clinicName: 'Sai Dental'
  });
});
```

## Security

- ✅ Helmet for security headers
- ✅ CORS configuration
- ✅ Input validation with Joi
- ✅ MongoDB injection protection
- ⚠️ TODO: Add JWT authentication
- ⚠️ TODO: Add rate limiting

## License

MIT

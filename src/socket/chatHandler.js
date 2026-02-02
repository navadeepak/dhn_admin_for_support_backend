import ChatMessage from '../models/ChatMessage.js';
import ChatSession from '../models/ChatSession.js';

class ChatSocketHandler {
    constructor(io) {
        this.io = io;
        this.clinicSockets = new Map(); // Map of clinicId -> socket.id
        this.adminSockets = new Set(); // Set of admin socket.ids
    }

    handleConnection(socket) {
        const { userType, clinicId, userName, adminId } = socket.handshake.auth;

        console.log(`🔌 New connection: ${userType} - ${userName || adminId}`);

        if (userType === 'dhn_admin') {
            this.handleAdminConnection(socket, adminId);
        } else if (clinicId) {
            this.handleClinicConnection(socket, clinicId, userName);
        } else {
            console.log('❌ Invalid connection - missing auth data');
            socket.disconnect();
        }
    }

    async handleAdminConnection(socket, adminId) {
        // Join admin room
        socket.join('dhn_admin');
        this.adminSockets.add(socket.id);

        console.log(`✅ DHN Admin connected: ${adminId}`);

        // Send list of all clinic sessions
        try {
            const sessions = await ChatSession.find({}).sort({ lastActivity: -1 });
            socket.emit('clinic:list', sessions);
        } catch (error) {
            console.error('Error fetching clinic list:', error);
        }

        // Handle admin events
        socket.on('message:send', (data) => this.handleAdminMessage(socket, data));
        socket.on('typing:start', (data) => this.handleAdminTyping(socket, data, true));
        socket.on('typing:stop', (data) => this.handleAdminTyping(socket, data, false));
        socket.on('message:read', (data) => this.handleAdminRead(socket, data));

        socket.on('disconnect', () => {
            this.adminSockets.delete(socket.id);
            console.log(`❌ DHN Admin disconnected: ${adminId}`);
        });
    }

    async handleClinicConnection(socket, clinicId, userName) {
        // Join clinic room
        socket.join(`clinic_${clinicId}`);
        this.clinicSockets.set(clinicId, socket.id);

        console.log(`✅ Clinic connected: ${clinicId} - ${userName}`);

        // Update session status
        try {
            await ChatSession.findOneAndUpdate(
                { clinicId },
                {
                    clinicId,
                    isOnline: true,
                    lastActivity: new Date(),
                },
                { upsert: true, new: true }
            );

            // Notify admin that clinic is online
            this.io.to('dhn_admin').emit('clinic:online', {
                clinicId,
                clinicName: userName,
            });
        } catch (error) {
            console.error('Error updating clinic session:', error);
        }

        // Handle clinic events
        socket.on('message:send', (data) => this.handleClinicMessage(socket, clinicId, data));
        socket.on('typing:start', () => this.handleClinicTyping(clinicId, true));
        socket.on('typing:stop', () => this.handleClinicTyping(clinicId, false));
        socket.on('message:read', (data) => this.handleClinicRead(clinicId, data));

        socket.on('disconnect', async () => {
            this.clinicSockets.delete(clinicId);
            console.log(`❌ Clinic disconnected: ${clinicId}`);

            // Update session status
            try {
                await ChatSession.findOneAndUpdate(
                    { clinicId },
                    { isOnline: false, lastActivity: new Date() }
                );

                // Notify admin that clinic is offline
                this.io.to('dhn_admin').emit('clinic:offline', {
                    clinicId,
                    clinicName: userName,
                });
            } catch (error) {
                console.error('Error updating clinic session:', error);
            }
        });
    }

    async handleClinicMessage(socket, clinicId, data) {
        try {
            // Save message to database
            const message = await ChatMessage.create({
                clinicId,
                clinicName: data.clinicName || data.senderName,
                sender: 'clinic',
                senderName: data.senderName,
                message: data.message,
                timestamp: new Date(),
                status: 'sent',
            });

            // Update session
            await ChatSession.findOneAndUpdate(
                { clinicId },
                {
                    lastMessage: {
                        message: data.message,
                        sender: 'clinic',
                        senderName: data.senderName,
                        timestamp: new Date(),
                    },
                    $inc: { unreadCount: 1 },
                    lastActivity: new Date(),
                },
                { upsert: true }
            );

            // Send to DHN admin
            this.io.to('dhn_admin').emit('message:received', {
                clinicId,
                clinicName: data.clinicName || data.senderName,
                message: message.toObject(),
            });

            // Send status back to clinic
            socket.emit('message:status', {
                messageId: message._id,
                status: 'delivered',
            });

            console.log(`📨 Message from ${clinicId}: ${data.message.substring(0, 50)}...`);
        } catch (error) {
            console.error('Error handling clinic message:', error);
            socket.emit('error', { message: 'Failed to send message' });
        }
    }

    async handleAdminMessage(socket, data) {
        const { clinicId, message, senderName } = data;

        try {
            // Save message to database
            const savedMessage = await ChatMessage.create({
                clinicId,
                clinicName: data.clinicName || '',
                sender: 'dhn',
                senderName: senderName || 'DHN Support',
                message,
                timestamp: new Date(),
                status: 'sent',
            });

            // Update session
            await ChatSession.findOneAndUpdate(
                { clinicId },
                {
                    lastMessage: {
                        message,
                        sender: 'dhn',
                        senderName: senderName || 'DHN Support',
                        timestamp: new Date(),
                    },
                    lastActivity: new Date(),
                },
                { upsert: true }
            );

            // Send to clinic
            this.io.to(`clinic_${clinicId}`).emit('message:received', savedMessage.toObject());

            // Shim: If sending to DHN-C-0006, also send to clinic_1 (legacy room)
            if (clinicId === "DHN-C-0006") {
                this.io.to('clinic_1').emit('message:received', savedMessage.toObject());
            }

            // Send status back to admin
            socket.emit('message:status', {
                messageId: savedMessage._id,
                status: 'delivered',
            });

            console.log(`📨 Message to ${clinicId}: ${message.substring(0, 50)}...`);
        } catch (error) {
            console.error('Error handling admin message:', error);
            socket.emit('error', { message: 'Failed to send message' });
        }
    }

    handleClinicTyping(clinicId, isTyping) {
        const event = isTyping ? 'typing:start' : 'typing:stop';
        this.io.to('dhn_admin').emit(event, { clinicId });
    }

    handleAdminTyping(socket, data, isTyping) {
        const { clinicId } = data;
        const event = isTyping ? 'typing:start' : 'typing:stop';
        this.io.to(`clinic_${clinicId}`).emit(event, { senderName: 'DHN Support' });
    }

    async handleClinicRead(clinicId, data) {
        // Mark DHN messages as read by clinic
        try {
            await ChatMessage.updateMany(
                { clinicId, sender: 'dhn', status: { $ne: 'read' } },
                { status: 'read' }
            );
        } catch (error) {
            console.error('Error marking messages as read:', error);
        }
    }

    async handleAdminRead(socket, data) {
        const { clinicId } = data;

        try {
            // Mark clinic messages as read
            await ChatMessage.updateMany(
                { clinicId, sender: 'clinic', status: { $ne: 'read' } },
                { status: 'read' }
            );

            // Reset unread count
            await ChatSession.findOneAndUpdate(
                { clinicId },
                { unreadCount: 0 }
            );
        } catch (error) {
            console.error('Error marking messages as read:', error);
        }
    }
}

export default ChatSocketHandler;

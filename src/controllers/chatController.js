import ChatMessage from '../models/ChatMessage.js';
import ChatSession from '../models/ChatSession.js';

// Get all messages for a specific clinic
export const getClinicMessages = async (req, res) => {
    try {
        const { clinicId } = req.params;
        const { limit = 100, skip = 0 } = req.query;

        // Shim for legacy ID "1" -> "DHN-C-0006"
        const query = { clinicId };
        if (clinicId === "DHN-C-0006" || clinicId === "1") {
            delete query.clinicId;
            query.$or = [{ clinicId: "DHN-C-0006" }, { clinicId: "1" }];
        }

        const messages = await ChatMessage.find(query)
            .sort({ timestamp: -1 })
            .limit(parseInt(limit))
            .skip(parseInt(skip));

        res.json({
            success: true,
            count: messages.length,
            messages: messages.reverse(), // Return in chronological order
        });
    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch messages',
            error: error.message,
        });
    }
};

// Send a message (REST fallback)
export const sendMessage = async (req, res) => {
    try {
        const { clinicId, sender, senderName, message } = req.body;

        const newMessage = await ChatMessage.create({
            clinicId,
            sender,
            senderName,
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
                    sender,
                    senderName,
                    timestamp: new Date(),
                },
                lastActivity: new Date(),
            },
            { upsert: true }
        );

        res.status(201).json({
            success: true,
            message: newMessage,
        });
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send message',
            error: error.message,
        });
    }
};

// Update message status
export const updateMessageStatus = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { status } = req.body;

        const message = await ChatMessage.findByIdAndUpdate(
            messageId,
            { status },
            { new: true }
        );

        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found',
            });
        }

        res.json({
            success: true,
            message,
        });
    } catch (error) {
        console.error('Error updating message status:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update message status',
            error: error.message,
        });
    }
};

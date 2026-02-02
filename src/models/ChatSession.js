import mongoose from 'mongoose';

const chatSessionSchema = new mongoose.Schema(
    {
        clinicId: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        clinicName: {
            type: String,
            required: true,
        },
        lastMessage: {
            message: String,
            sender: String,
            senderName: String,
            timestamp: Date,
        },
        unreadCount: {
            type: Number,
            default: 0,
        },
        isOnline: {
            type: Boolean,
            default: false,
        },
        lastActivity: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

const ChatSession = mongoose.model('ChatSession', chatSessionSchema);

export default ChatSession;

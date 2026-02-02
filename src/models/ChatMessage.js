import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
    {
        clinicId: {
            type: String,
            required: true,
            index: true,
        },
        clinicName: {
            type: String,
            required: true,
        },
        sender: {
            type: String,
            required: true,
            enum: ['clinic', 'dhn'],
        },
        senderName: {
            type: String,
            required: true,
        },
        message: {
            type: String,
            required: true,
            trim: true,
        },
        timestamp: {
            type: Date,
            default: Date.now,
        },
        status: {
            type: String,
            enum: ['sent', 'delivered', 'read'],
            default: 'sent',
        },
        attachments: [{
            filename: String,
            url: String,
            type: String,
        }],
    },
    {
        timestamps: true,
    }
);

// Index for faster queries
chatMessageSchema.index({ clinicId: 1, timestamp: -1 });
chatMessageSchema.index({ status: 1 });

const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);

export default ChatMessage;

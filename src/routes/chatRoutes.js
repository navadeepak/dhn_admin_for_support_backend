import express from 'express';
import {
    getClinicMessages,
    sendMessage,
    updateMessageStatus,
} from '../controllers/chatController.js';

const router = express.Router();

// Get messages for a clinic
router.get('/messages/:clinicId', getClinicMessages);

// Send a message (REST fallback)
router.post('/messages', sendMessage);

// Update message status
router.put('/messages/:messageId/status', updateMessageStatus);

export default router;

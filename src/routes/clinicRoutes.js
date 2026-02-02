import express from 'express';
import {
    getAllClinics,
    getAdminClinicMessages,
    getChatStats,
} from '../controllers/clinicController.js';

const router = express.Router();

// Get all clinics with chat sessions
router.get('/clinics', getAllClinics);

// Get messages for a specific clinic (admin view)
router.get('/messages/:clinicId', getAdminClinicMessages);

// Get chat statistics
router.get('/stats', getChatStats);

export default router;

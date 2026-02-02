import mongoose from 'mongoose';
import ChatSession from '../models/ChatSession.js';
import ChatMessage from '../models/ChatMessage.js';

// Get all clinics with their chat sessions
export const getAllClinics = async (req, res) => {
    try {
        // Get clinic registrations from the existing collection
        // Check if model already exists to avoid overwrite error
        const ClinicRegistration = mongoose.models.ClinicRegistration || mongoose.model(
            'ClinicRegistration',
            new mongoose.Schema({}, { strict: false }),
            'clinicregisterations'
        );

        const clinics = await ClinicRegistration.find({ status: 'enabled' });

        // Get chat sessions for each clinic
        const sessions = await ChatSession.find({});
        const sessionMap = new Map(sessions.map(s => [s.clinicId, s]));

        // Combine clinic data with session data
        const clinicsWithSessions = clinics.map(clinic => {
            // Shim for legacy ID "1" -> "DHN-C-0006"
            let session = sessionMap.get(clinic.cid);
            if (!session && clinic.cid === "DHN-C-0006") {
                session = sessionMap.get("1");
            }
            session = session || {};
            return {
                clinicId: clinic.cid,
                clinicName: clinic.clinicName,
                doctorName: clinic.doctorName,
                subdomainName: clinic.subdomainName,
                phno: clinic.phno,
                address: clinic.address,
                lastMessage: session.lastMessage || null,
                unreadCount: session.unreadCount || 0,
                isOnline: session.isOnline || false,
                lastActivity: session.lastActivity || clinic.updatedAt,
            };
        });

        res.json({
            success: true,
            count: clinicsWithSessions.length,
            clinics: clinicsWithSessions,
        });
    } catch (error) {
        console.error('Error fetching clinics:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch clinics',
            error: error.message,
        });
    }
};

// Get messages for a specific clinic (admin view)
export const getAdminClinicMessages = async (req, res) => {
    try {
        const { clinicId } = req.params;
        const { limit = 100, skip = 0 } = req.query;

        // Create query to handle legacy ID "1" for Sai Dental
        const query = { clinicId };
        if (clinicId === "DHN-C-0006") {
            // Search for either standard ID or legacy ID "1"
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
            messages: messages.reverse(),
        });
    } catch (error) {
        console.error('Error fetching admin messages:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch messages',
            error: error.message,
        });
    }
};

// Get chat statistics
export const getChatStats = async (req, res) => {
    try {
        const totalMessages = await ChatMessage.countDocuments();
        const totalSessions = await ChatSession.countDocuments();
        const activeSessions = await ChatSession.countDocuments({ isOnline: true });
        const unreadMessages = await ChatSession.aggregate([
            { $group: { _id: null, total: { $sum: '$unreadCount' } } }
        ]);

        res.json({
            success: true,
            stats: {
                totalMessages,
                totalSessions,
                activeSessions,
                unreadMessages: unreadMessages[0]?.total || 0,
            },
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch statistics',
            error: error.message,
        });
    }
};

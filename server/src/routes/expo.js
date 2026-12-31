import { Router } from 'express';
import ExpoRegistration from '../models/ExpoRegistration.js';
import { authenticateToken } from '../middleware/auth.js';
import {
    EXPO_TEAMS,
    EXPO_TEAM_COUNT,
    EXPO_PROBLEM_STATEMENTS,
    EXPO_PS_CAP,
    EXPO_MAX_SUBMISSIONS
} from '../config/expoTeams.js';

/* The public Expo page and its registration form are retired. What teams
   submitted stays in the database, and admins can still read it here. */
const router = Router();

/** { psId: number of teams on it } for every problem statement. */
async function problemStatementCounts() {
    const counts = Object.fromEntries(Object.keys(EXPO_PROBLEM_STATEMENTS).map((id) => [id, 0]));
    const grouped = await ExpoRegistration.aggregate([{ $group: { _id: '$problemStatement', n: { $sum: 1 } } }]);
    for (const g of grouped) if (g._id in counts) counts[g._id] = g.n;
    return counts;
}

// GET /api/expo/registrations (admin): every registration plus teams still missing.
router.get('/registrations', authenticateToken, async (_req, res) => {
    try {
        const rows = await ExpoRegistration.find().sort({ teamNo: 1 }).lean();
        const registered = new Set(rows.map((r) => r.teamNo));
        const missingTeams = [...EXPO_TEAMS.keys()].filter((t) => !registered.has(t)).sort((a, b) => a - b);
        return res.json({
            totalTeams: EXPO_TEAM_COUNT,
            cap: EXPO_PS_CAP,
            maxSubmissions: EXPO_MAX_SUBMISSIONS,
            counts: await problemStatementCounts(),
            missingTeams,
            registrations: rows.map((r) => ({
                id: r._id.toString(),
                teamNo: r.teamNo,
                teamName: r.teamName,
                problemStatement: r.problemStatement,
                problemStatementTitle: EXPO_PROBLEM_STATEMENTS[r.problemStatement] || r.problemStatement,
                captainName: r.captainName,
                captainRollNo: r.captainRollNo,
                captainPhone: r.captainPhone,
                captainEmail: r.captainEmail,
                members: (EXPO_TEAMS.get(r.teamNo) || []).map((m) => m.name),
                submissions: r.submissions,
                createdAt: r.createdAt,
                updatedAt: r.updatedAt
            }))
        });
    } catch (err) {
        console.error('Error listing expo registrations:', err);
        return res.status(500).json({ error: 'Could not load expo registrations.' });
    }
});

export default router;

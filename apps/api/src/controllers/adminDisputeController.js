// apps/api/src/controllers/adminDisputeController.js
import Dispute, { RESOLUTIONS } from '../models/Dispute.js';
import { resolveDispute } from '../services/disputeService.js';

// GET /api/admin/disputes?status=open|resolved
export async function listDisputes(req, res, next) {
  try {
    const status = req.query.status === 'resolved' ? 'resolved' : 'open';
    const items = await Dispute.find({ status })
      .sort({ createdAt: status === 'open' ? 1 : -1 })
      .limit(200)
      .populate('order', 'snapshot amounts status delivery tracking')
      .populate('buyer', 'name email')
      .populate('seller', 'name email');
    res.json({ items });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/disputes/:id/resolve
// { resolution: 'refund_full'|'refund_partial'|'release_to_seller', refundOre?, note }
export async function adminResolve(req, res, next) {
  try {
    const { resolution, refundOre, note } = req.body;
    if (!RESOLUTIONS.includes(resolution) || resolution === 'withdrawn') {
      return res.status(400).json({ error: 'Invalid resolution' });
    }
    if (!note || String(note).trim().length < 5) {
      return res.status(400).json({ error: 'Add a short note explaining the decision' });
    }
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) return res.status(404).json({ error: 'Dispute not found' });

    const result = await resolveDispute(dispute, {
      resolution,
      refundOre,
      by: 'admin',
      note: String(note).trim(),
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

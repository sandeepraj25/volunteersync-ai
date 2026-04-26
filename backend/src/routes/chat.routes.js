const router = require('express').Router();

const { requireAuth, requireRole } = require('../middleware/auth');
const { handleChat } = require('../services/chat/chatService');

router.post('/', requireAuth, requireRole('ngo'), async (req, res, next) => {
  try {
    const { message } = req.body || {};
    const out = await handleChat({ ngoUserId: req.user.id, message });
    res.json(out);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

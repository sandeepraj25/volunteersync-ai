const router = require('express').Router();
const jwt = require('jsonwebtoken');

const User = require('../models/User');
const { signupSchema, loginSchema } = require('../validators/auth.validators');

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/signup', async (req, res, next) => {
  try {
    const parsed = signupSchema.parse(req.body);

    const existing = await User.findOne({ email: parsed.email });
    if (existing) return res.status(409).json({ message: 'Email already in use' });

    const passwordHash = await User.hashPassword(parsed.password);
    const user = await User.create({
      name: parsed.name,
      orgName: parsed.orgName,
      email: parsed.email,
      passwordHash,
      role: 'ngo',
    });

    const token = signToken(user);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, orgName: user.orgName } });
  } catch (err) {
    if (err?.name === 'ZodError') return res.status(400).json({ message: err.errors?.[0]?.message || 'Invalid input' });
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);

    const user = await User.findOne({ email: parsed.email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await user.verifyPassword(parsed.password);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const token = signToken(user);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, orgName: user.orgName } });
  } catch (err) {
    if (err?.name === 'ZodError') return res.status(400).json({ message: err.errors?.[0]?.message || 'Invalid input' });
    next(err);
  }
});

module.exports = router;

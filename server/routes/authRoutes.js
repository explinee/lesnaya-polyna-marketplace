import express from 'express';
import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }
  next();
};

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Введите имя').isLength({ max: 100 }),
    body('email').isEmail().withMessage('Введите корректный email').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Пароль минимум 6 символов'),
  ],
  validate,
  async (req, res) => {
    try {
      const { name, email, password } = req.body;
      const exists = await User.findOne({ email });
      if (exists) {
        return res.status(400).json({ message: 'Пользователь с таким email уже существует' });
      }
      const user = await User.create({ name, email, password });
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } catch (err) {
      res.status(500).json({ message: 'Ошибка регистрации' });
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Введите корректный email').normalizeEmail(),
    body('password').notEmpty().withMessage('Введите пароль'),
  ],
  validate,
  async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email }).select('+password');
      if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json({ message: 'Неверный email или пароль' });
      }
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } catch {
      res.status(500).json({ message: 'Ошибка входа' });
    }
  }
);

router.get('/profile', protect, async (req, res) => {
  res.json(req.user);
});

router.put(
  '/profile',
  protect,
  [
    body('name').optional().trim().notEmpty().withMessage('Имя не может быть пустым'),
    body('phone').optional().trim().isLength({ max: 20 }),
    body('address').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  async (req, res) => {
    try {
      const user = await User.findById(req.user._id);
      if (!user) return res.status(404).json({ message: 'Пользователь не найден' });

      user.name = req.body.name ?? user.name;
      user.phone = req.body.phone ?? user.phone;
      user.address = req.body.address ?? user.address;

      if (req.body.password) {
        user.password = req.body.password;
      }

      const updated = await user.save();
      res.json({
        _id: updated._id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        address: updated.address,
        role: updated.role,
      });
    } catch {
      res.status(500).json({ message: 'Ошибка обновления профиля' });
    }
  }
);

export default router;

import express from 'express';
import { body, validationResult } from 'express-validator';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import { protect } from '../middleware/auth.js';
import {
  createYooKassaPayment,
  getPaymentUrl,
  isPaymentAvailable,
} from '../services/yookassa.js';
import { restoreOrderStock } from '../utils/orderHelpers.js';

const router = express.Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }
  next();
};

router.post(
  '/',
  protect,
  [
    body('orderItems').isArray({ min: 1 }).withMessage('Корзина пуста'),
    body('orderItems.*.product').notEmpty(),
    body('orderItems.*.quantity').isInt({ min: 1 }),
    body('shippingAddress.name').trim().notEmpty(),
    body('shippingAddress.phone').trim().notEmpty(),
    body('shippingAddress.address').trim().notEmpty(),
    body('shippingAddress.city').trim().notEmpty(),
    body('deliveryMethod').isIn(['courier', 'pickup', 'post']),
    body('paymentMethod').isIn(['cash', 'online']).withMessage('Выберите способ оплаты'),
  ],
  validate,
  async (req, res) => {
    let order = null;

    try {
      const { orderItems, shippingAddress, deliveryMethod, paymentMethod } = req.body;

      if (paymentMethod === 'online' && !isPaymentAvailable()) {
        return res.status(503).json({
          message: 'Онлайн-оплата временно недоступна. Настройте ЮKassa или включите PAYMENT_MOCK=true.',
        });
      }

      let totalPrice = 0;
      const items = [];

      for (const item of orderItems) {
        const product = await Product.findById(item.product);
        if (!product) {
          return res.status(404).json({ message: 'Товар не найден' });
        }
        if (product.stock < item.quantity) {
          return res.status(400).json({
            message: `Недостаточно товара «${product.name}» на складе`,
          });
        }
        items.push({
          product: product._id,
          name: product.name,
          image: product.image,
          price: product.price,
          quantity: item.quantity,
        });
        totalPrice += product.price * item.quantity;
        product.stock -= item.quantity;
        await product.save();
      }

      const deliveryCosts = { courier: 500, pickup: 0, post: 350 };
      totalPrice += deliveryCosts[deliveryMethod] || 0;

      order = await Order.create({
        user: req.user._id,
        orderItems: items,
        shippingAddress,
        deliveryMethod,
        paymentMethod,
        totalPrice,
        isPaid: false,
        paymentStatus: 'pending',
      });

      if (paymentMethod === 'online') {
        try {
          const payment = await createYooKassaPayment(order);
          order.yookassaPaymentId = payment.id;
          await order.save();

          const paymentUrl = getPaymentUrl(payment);
          if (!paymentUrl) {
            throw new Error('Не удалось получить ссылку на оплату');
          }

          return res.status(201).json({ order, paymentUrl });
        } catch (payErr) {
          await restoreOrderStock(order);
          await order.deleteOne();
          return res.status(502).json({
            message: payErr.message || 'Ошибка создания платежа ЮMoney',
          });
        }
      }

      res.status(201).json({ order });
    } catch (err) {
      if (order?._id) {
        await restoreOrderStock(order).catch(() => {});
        await Order.findByIdAndDelete(order._id).catch(() => {});
      }
      console.error('Order create error:', err.message);
      res.status(500).json({ message: 'Ошибка оформления заказа' });
    }
  }
);

router.get('/reviewable', protect, async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id,
      status: { $ne: 'cancelled' },
    }).populate('orderItems.product', 'name slug image');

    const productsMap = new Map();
    for (const order of orders) {
      for (const item of order.orderItems) {
        if (!item.product?._id) continue;
        const id = item.product._id.toString();
        if (!productsMap.has(id)) {
          productsMap.set(id, {
            productId: id,
            name: item.name || item.product.name,
            slug: item.product.slug,
            image: item.product.image,
          });
        }
      }
    }

    if (!productsMap.size) return res.json([]);

    const reviewed = await Review.find({
      user: req.user._id,
      product: { $in: [...productsMap.keys()] },
    }).select('product');

    const reviewedIds = new Set(reviewed.map((r) => r.product.toString()));
    const reviewable = [...productsMap.values()].filter((p) => !reviewedIds.has(p.productId));

    res.json(reviewable);
  } catch {
    res.status(500).json({ message: 'Ошибка загрузки товаров для отзыва' });
  }
});

router.get('/my', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate('orderItems.product', 'name slug image')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch {
    res.status(500).json({ message: 'Ошибка загрузки заказов' });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate(
      'orderItems.product',
      'name slug image'
    );
    if (!order) return res.status(404).json({ message: 'Заказ не найден' });
    if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Доступ запрещён' });
    }
    res.json(order);
  } catch {
    res.status(500).json({ message: 'Ошибка загрузки заказа' });
  }
});

export default router;

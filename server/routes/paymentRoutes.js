import express from 'express';
import Order from '../models/Order.js';
import { protect } from '../middleware/auth.js';
import {
  createYooKassaPayment,
  getYooKassaPayment,
  getPaymentUrl,
  isPaymentSucceeded,
  isPaymentCanceled,
  isPaymentAvailable,
  isPaymentMockEnabled,
  isMockPaymentId,
} from '../services/yookassa.js';
import {
  findOrderByPayment,
  markOrderPaid,
  markOrderPaymentFailed,
} from '../utils/orderHelpers.js';

const router = express.Router();

async function syncOrderWithPayment(order, payment) {
  if (!order || !payment) return order;

  if (isPaymentSucceeded(payment) && !order.isPaid) {
    return markOrderPaid(order, payment.id);
  }

  if (isPaymentCanceled(payment) && order.paymentStatus === 'pending') {
    return markOrderPaymentFailed(order);
  }

  if (!order.yookassaPaymentId && payment.id) {
    order.yookassaPaymentId = payment.id;
    await order.save();
  }

  return order;
}

router.post('/webhook', async (req, res) => {
  try {
    const { event, object: payment } = req.body;

    if (!payment) {
      return res.status(200).send();
    }

    const order = await findOrderByPayment(payment);
    if (!order) {
      return res.status(200).send();
    }

    if (event === 'payment.succeeded') {
      await syncOrderWithPayment(order, payment);
    } else if (event === 'payment.canceled') {
      await syncOrderWithPayment(order, { ...payment, status: 'canceled' });
    }

    res.status(200).send();
  } catch (err) {
    console.error('YooKassa webhook error:', err.message);
    res.status(200).send();
  }
});

router.get('/status', (req, res) => {
  res.json({
    configured: isPaymentAvailable(),
    mock: isPaymentMockEnabled(),
    yookassa: Boolean(process.env.YOOKASSA_SHOP_ID && process.env.YOOKASSA_SECRET_KEY),
  });
});

router.post('/orders/:id/pay', protect, async (req, res) => {
  try {
    if (!isPaymentAvailable()) {
      return res.status(503).json({
        message: 'Онлайн-оплата недоступна. Настройте ЮKassa или PAYMENT_MOCK=true.',
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Заказ не найден' });

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Доступ запрещён' });
    }

    if (order.paymentMethod !== 'online') {
      return res.status(400).json({ message: 'Заказ не предназначен для онлайн-оплаты' });
    }

    if (order.isPaid) {
      return res.status(400).json({ message: 'Заказ уже оплачен' });
    }

    if (order.status === 'cancelled') {
      return res.status(400).json({ message: 'Заказ отменён' });
    }

    if (order.yookassaPaymentId && !isMockPaymentId(order.yookassaPaymentId)) {
      const existing = await getYooKassaPayment(order.yookassaPaymentId);
      if (isPaymentSucceeded(existing)) {
        const updated = await markOrderPaid(order, existing.id);
        return res.json({ order: updated, paymentUrl: null, paid: true });
      }
      if (!isPaymentCanceled(existing)) {
        const url = getPaymentUrl(existing);
        if (url) {
          return res.json({ order, paymentUrl: url, paid: false });
        }
      }
    }

    const payment = await createYooKassaPayment(order);
    order.yookassaPaymentId = payment.id;
    await order.save();

    const paymentUrl = getPaymentUrl(payment);
    if (!paymentUrl) {
      return res.status(502).json({ message: 'Не удалось получить ссылку на оплату' });
    }

    res.json({ order, paymentUrl, paid: false });
  } catch (err) {
    console.error('Payment create error:', err.message);
    res.status(502).json({
      message: err.message || 'Ошибка создания платежа',
    });
  }
});

router.post('/orders/:id/check', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Заказ не найден' });

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Доступ запрещён' });
    }

    if (order.isPaid) {
      return res.json({ order, paid: true });
    }

    if (!order.yookassaPaymentId) {
      return res.json({ order, paid: false });
    }

    if (isMockPaymentId(order.yookassaPaymentId) && isPaymentMockEnabled()) {
      const updated = await markOrderPaid(order, order.yookassaPaymentId);
      return res.json({ order: updated, paid: true, paymentStatus: 'succeeded' });
    }

    if (!isPaymentAvailable()) {
      return res.json({ order, paid: false });
    }

    const payment = await getYooKassaPayment(order.yookassaPaymentId);
    const updated = await syncOrderWithPayment(order, payment);

    res.json({
      order: updated,
      paid: updated.isPaid,
      paymentStatus: payment.status,
    });
  } catch (err) {
    console.error('Payment check error:', err.message);
    res.status(502).json({ message: 'Ошибка проверки оплаты' });
  }
});

export default router;

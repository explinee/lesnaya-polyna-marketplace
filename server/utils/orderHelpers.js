import Product from '../models/Product.js';
import Order from '../models/Order.js';

export async function restoreOrderStock(order) {
  for (const item of order.orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity },
    });
  }
}

export async function markOrderPaid(order, paymentId) {
  order.isPaid = true;
  order.paymentStatus = 'paid';
  order.paidAt = new Date();
  if (paymentId) order.yookassaPaymentId = paymentId;
  if (order.status === 'new') order.status = 'processing';
  await order.save();
  return order;
}

export async function markOrderPaymentFailed(order) {
  order.paymentStatus = 'failed';
  order.status = 'cancelled';
  await order.save();
  await restoreOrderStock(order);
  return order;
}

export async function findOrderByPayment(payment) {
  const orderId = payment?.metadata?.orderId;
  if (orderId) {
    const order = await Order.findById(orderId);
    if (order) return order;
  }
  if (payment?.id) {
    return Order.findOne({ yookassaPaymentId: payment.id });
  }
  return null;
}

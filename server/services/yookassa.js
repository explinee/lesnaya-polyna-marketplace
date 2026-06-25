const API_URL = 'https://api.yookassa.ru/v3';

function getAuthHeader() {
  const shopId = process.env.YOOKASSA_SHOP_ID;
  const secret = process.env.YOOKASSA_SECRET_KEY;
  if (!shopId || !secret) return null;
  return `Basic ${Buffer.from(`${shopId}:${secret}`).toString('base64')}`;
}

export function isYooKassaConfigured() {
  return Boolean(process.env.YOOKASSA_SHOP_ID && process.env.YOOKASSA_SECRET_KEY);
}

export function isPaymentMockEnabled() {
  return String(process.env.PAYMENT_MOCK || '').trim().toLowerCase() === 'true';
}

export function isPaymentAvailable() {
  return isYooKassaConfigured() || isPaymentMockEnabled();
}

export function createMockPayment(order) {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const id = `mock_${order._id}_${Date.now()}`;

  return {
    id,
    status: 'pending',
    confirmation: {
      type: 'redirect',
      confirmation_url: `${clientUrl}/zakaz/${order._id}?payment=mock&pid=${id}`,
    },
  };
}

export function isMockPaymentId(paymentId) {
  return String(paymentId || '').startsWith('mock_');
}

async function yookassaRequest(path, options = {}) {
  const auth = getAuthHeader();
  if (!auth) {
    const err = new Error('Платёжная система не настроена');
    err.code = 'YOOKASSA_NOT_CONFIGURED';
    throw err;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: auth,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.description || 'Ошибка платёжной системы ЮMoney');
    err.code = 'YOOKASSA_API_ERROR';
    err.details = data;
    throw err;
  }

  return data;
}

export async function createYooKassaPayment(order) {
  if (isPaymentMockEnabled() && !isYooKassaConfigured()) {
    return createMockPayment(order);
  }

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const returnUrl = `${clientUrl}/zakaz/${order._id}?payment=return`;

  return yookassaRequest('/payments', {
    method: 'POST',
    headers: {
      'Idempotence-Key': `${order._id}-${Date.now()}`,
    },
    body: JSON.stringify({
      amount: {
        value: order.totalPrice.toFixed(2),
        currency: 'RUB',
      },
      capture: true,
      confirmation: {
        type: 'redirect',
        return_url: returnUrl,
      },
      description: `Заказ #${order._id.toString().slice(-6).toUpperCase()} — Лесная Поляна`,
      metadata: {
        orderId: order._id.toString(),
      },
    }),
  });
}

export async function getYooKassaPayment(paymentId) {
  if (isMockPaymentId(paymentId)) {
    return { id: paymentId, status: 'pending' };
  }
  return yookassaRequest(`/payments/${paymentId}`, { method: 'GET' });
}

export function getPaymentUrl(payment) {
  return payment?.confirmation?.confirmation_url || null;
}

export function isPaymentSucceeded(payment) {
  return payment?.status === 'succeeded';
}

export function isPaymentCanceled(payment) {
  return payment?.status === 'canceled';
}

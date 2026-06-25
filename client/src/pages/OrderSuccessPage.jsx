import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import SEO from '../components/SEO';
import ProtectedRoute from '../components/ProtectedRoute';
import Loader from '../components/Loader';
import {
  DELIVERY_METHODS,
  ORDER_STATUS,
  getPaymentLabel,
  formatPrice,
  formatDate,
} from '../utils/constants';
import './OrderSuccessPage.scss';

function OrderSuccessContent() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [error, setError] = useState('');

  const loadOrder = async () => {
    const res = await api.get(`/orders/${id}`);
    setOrder(res.data);
    return res.data;
  };

  useEffect(() => {
    loadOrder()
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!order || order.isPaid || order.paymentMethod !== 'online') return;
    const paymentParam = searchParams.get('payment');
    if (paymentParam !== 'return' && paymentParam !== 'mock') return;

    setChecking(true);
    api.post(`/payments/orders/${id}/check`)
      .then((res) => setOrder(res.data.order))
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [id, order?._id, order?.isPaid, order?.paymentMethod, searchParams]);

  const handlePay = async () => {
    setError('');
    setPayLoading(true);
    try {
      const res = await api.post(`/payments/orders/${id}/pay`);
      if (res.data.paid) {
        setOrder(res.data.order);
      } else if (res.data.paymentUrl) {
        window.location.href = res.data.paymentUrl;
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Не удалось создать платёж');
    } finally {
      setPayLoading(false);
    }
  };

  if (loading) return <Loader />;
  if (!order) {
    return (
      <div className="empty-state">
        <h3>Заказ не найден</h3>
        <Link to="/kabinet" className="btn-primary">Личный кабинет</Link>
      </div>
    );
  }

  const isOnlinePending = order.paymentMethod === 'online' && !order.isPaid && order.status !== 'cancelled';
  const title = isOnlinePending ? 'Заказ оформлен — ожидает оплаты' : 'Заказ успешно оформлен!';

  return (
    <>
      <SEO title={isOnlinePending ? 'Оплата заказа' : 'Заказ оформлен'} />

      <div className="order-success">
        <div className="container">
          <div className="order-success__card">
            <div className={`order-success__icon ${isOnlinePending ? 'order-success__icon--pending' : ''}`}>
              {isOnlinePending ? '₽' : '✓'}
            </div>
            <h1>{title}</h1>
            <p>Номер заказа: <strong>#{order._id.slice(-6).toUpperCase()}</strong></p>

            {isOnlinePending ? (
              <p className="order-success__info">
                Оплатите заказ онлайн через ЮMoney (ЮKassa). После оплаты статус обновится автоматически.
              </p>
            ) : (
              <p className="order-success__info">
                Мы свяжемся с вами по телефону {order.shippingAddress.phone} для подтверждения.
              </p>
            )}

            {checking && <p className="order-success__checking">Проверяем оплату...</p>}
            {error && <div className="alert alert--error">{error}</div>}

            <div className="order-success__details">
              <div className="order-success__row">
                <span>Дата</span>
                <span>{formatDate(order.createdAt)}</span>
              </div>
              <div className="order-success__row">
                <span>Доставка</span>
                <span>{DELIVERY_METHODS[order.deliveryMethod]?.name}</span>
              </div>
              <div className="order-success__row">
                <span>Оплата</span>
                <span>{getPaymentLabel(order.paymentMethod, order.isPaid)}</span>
              </div>
              <div className="order-success__row">
                <span>Статус</span>
                <span>{ORDER_STATUS[order.status]}</span>
              </div>
              <div className="order-success__total">
                <span>Итого</span>
                <span>{formatPrice(order.totalPrice)}</span>
              </div>
            </div>

            <div className="order-success__actions">
              {isOnlinePending && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handlePay}
                  disabled={payLoading || checking}
                >
                  {payLoading ? 'Переход к оплате...' : 'Оплатить через ЮMoney'}
                </button>
              )}
              <Link to="/kabinet" className="btn-outline">Мои заказы</Link>
              <Link to="/katalog" className="btn-outline">Продолжить покупки</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function OrderSuccessPage() {
  return (
    <ProtectedRoute>
      <OrderSuccessContent />
    </ProtectedRoute>
  );
}

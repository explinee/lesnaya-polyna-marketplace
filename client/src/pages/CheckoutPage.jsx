import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import api from '../api/axios';
import SEO from '../components/SEO';
import ProtectedRoute from '../components/ProtectedRoute';
import { selectCartItems, selectCartTotal, clearCart } from '../store/slices/cartSlice';
import { DELIVERY_METHODS, PAYMENT_METHODS, formatPrice } from '../utils/constants';
import './CheckoutPage.scss';

function CheckoutForm() {
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartTotal);
  const { userInfo } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: userInfo?.name || '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    deliveryMethod: 'courier',
    paymentMethod: 'cash',
  });
  const [onlineAvailable, setOnlineAvailable] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/payments/status')
      .then((res) => setOnlineAvailable(res.data.configured))
      .catch(() => setOnlineAvailable(false));
  }, []);

  const deliveryCost = DELIVERY_METHODS[form.deliveryMethod]?.price || 0;
  const total = subtotal + deliveryCost;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/orders', {
        orderItems: items.map((i) => ({ product: i._id, quantity: i.quantity })),
        shippingAddress: {
          name: form.name,
          phone: form.phone,
          address: form.address,
          city: form.city,
          postalCode: form.postalCode,
        },
        deliveryMethod: form.deliveryMethod,
        paymentMethod: form.paymentMethod,
      });

      dispatch(clearCart());

      if (res.data.paymentUrl) {
        window.location.href = res.data.paymentUrl;
        return;
      }

      navigate(`/zakaz/${res.data.order._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Ошибка оформления заказа');
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    navigate('/korzina');
    return null;
  }

  const paymentOptions = Object.entries(PAYMENT_METHODS).filter(
    ([key]) => key !== 'online' || onlineAvailable
  );

  return (
    <>
      <SEO title="Оформление заказа" path="/oformlenie" />

      <div className="page-header">
        <div className="container">
          <h1>Оформление заказа</h1>
          <p>Заполните данные для доставки</p>
        </div>
      </div>

      <div className="section">
        <div className="container checkout-layout">
          <form className="checkout-form" onSubmit={handleSubmit}>
            {error && <div className="alert alert--error">{error}</div>}

            <div className="checkout-section">
              <h3>Контактные данные</h3>
              <div className="form-row">
                <div className="form-group">
                  <label>ФИО *</label>
                  <input name="name" required value={form.name} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label>Телефон *</label>
                  <input name="phone" required type="tel" placeholder="+7 (___) ___-__-__" value={form.phone} onChange={handleChange} />
                </div>
              </div>
            </div>

            <div className="checkout-section">
              <h3>Адрес доставки</h3>
              <div className="form-row">
                <div className="form-group">
                  <label>Город *</label>
                  <input name="city" required value={form.city} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label>Индекс</label>
                  <input name="postalCode" value={form.postalCode} onChange={handleChange} />
                </div>
              </div>
              <div className="form-group">
                <label>Адрес *</label>
                <input name="address" required placeholder="Улица, дом, квартира" value={form.address} onChange={handleChange} />
              </div>
            </div>

            <div className="checkout-section">
              <h3>Способ доставки</h3>
              <div className="option-cards">
                {Object.entries(DELIVERY_METHODS).map(([key, m]) => (
                  <label key={key} className={`option-card ${form.deliveryMethod === key ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value={key}
                      checked={form.deliveryMethod === key}
                      onChange={handleChange}
                    />
                    <div>
                      <strong>{m.name}</strong>
                      <span>{m.days} · {m.price ? formatPrice(m.price) : 'Бесплатно'}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="checkout-section">
              <h3>Способ оплаты</h3>
              <div className="option-cards">
                {paymentOptions.map(([key, m]) => (
                  <label key={key} className={`option-card ${form.paymentMethod === key ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={key}
                      checked={form.paymentMethod === key}
                      onChange={handleChange}
                    />
                    <div>
                      <strong>{m.name}</strong>
                      <span>{m.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
              {!onlineAvailable && (
                <p className="checkout-payment-note">
                  Для реальной оплаты укажите ключи ЮKassa в server/.env или включите PAYMENT_MOCK=true для демо.
                </p>
              )}
            </div>

            <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading
                ? 'Оформляем...'
                : form.paymentMethod === 'online'
                  ? 'Перейти к оплате'
                  : 'Подтвердить заказ'}
            </button>
          </form>

          <div className="checkout-summary">
            <h3>Ваш заказ</h3>
            {items.map((item) => (
              <div key={item._id} className="checkout-summary__item">
                <span>{item.name} × {item.quantity}</span>
                <span>{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="checkout-summary__row">
              <span>Доставка</span>
              <span>{deliveryCost ? formatPrice(deliveryCost) : 'Бесплатно'}</span>
            </div>
            <div className="checkout-summary__total">
              <span>Итого</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function CheckoutPage() {
  return (
    <ProtectedRoute>
      <CheckoutForm />
    </ProtectedRoute>
  );
}

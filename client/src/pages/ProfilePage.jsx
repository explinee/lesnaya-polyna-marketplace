import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import api from '../api/axios';
import SEO from '../components/SEO';
import ProtectedRoute from '../components/ProtectedRoute';
import Loader from '../components/Loader';
import { updateProfile } from '../store/slices/authSlice';
import { ORDER_STATUS, DELIVERY_METHODS, getPaymentLabel, formatPrice, formatDate } from '../utils/constants';
import './ProfilePage.scss';

function ProfileContent() {
  const { userInfo } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [reviewable, setReviewable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [profile, setProfile] = useState({
    name: userInfo?.name || '',
    phone: userInfo?.phone || '',
    address: userInfo?.address || '',
    password: '',
  });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');
  const [payingOrderId, setPayingOrderId] = useState(null);
  const [reviewForms, setReviewForms] = useState({});
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    api.get('/orders/my')
      .then((res) => setOrders(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (tab !== 'reviews') return;
    setReviewsLoading(true);
    api.get('/orders/reviewable')
      .then((res) => {
        setReviewable(res.data);
        const forms = {};
        res.data.forEach((p) => {
          forms[p.productId] = { rating: 5, comment: '' };
        });
        setReviewForms(forms);
      })
      .catch(() => setReviewable([]))
      .finally(() => setReviewsLoading(false));
  }, [tab]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileError('');
    try {
      const data = { name: profile.name, phone: profile.phone, address: profile.address };
      if (profile.password) data.password = profile.password;
      const res = await api.put('/auth/profile', data);
      dispatch(updateProfile(res.data));
      setProfileMsg('Данные успешно сохранены');
      setProfile({ ...profile, password: '' });
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Ошибка сохранения');
    }
  };

  const handlePayOrder = async (orderId) => {
    setProfileError('');
    setPayingOrderId(orderId);
    try {
      const res = await api.post(`/payments/orders/${orderId}/pay`);
      if (res.data.paid) {
        setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data.order : o)));
      } else if (res.data.paymentUrl) {
        window.location.href = res.data.paymentUrl;
      }
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Ошибка оплаты');
    } finally {
      setPayingOrderId(null);
    }
  };

  const handleReviewSubmit = async (e, productId) => {
    e.preventDefault();
    setReviewMsg('');
    setProfileError('');
    const form = reviewForms[productId];
    try {
      await api.post(`/products/${productId}/reviews`, form);
      setReviewMsg('Отзыв успешно отправлен');
      setReviewable((prev) => prev.filter((p) => p.productId !== productId));
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Ошибка отправки отзыва');
    }
  };

  const updateReviewForm = (productId, field, value) => {
    setReviewForms((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], [field]: value },
    }));
  };

  return (
    <>
      <SEO title="Личный кабинет" path="/kabinet" />

      <div className="page-header">
        <div className="container">
          <h1>Личный кабинет</h1>
          <p>Здравствуйте, {userInfo?.name}!</p>
        </div>
      </div>

      <div className="section">
        <div className="container profile-layout">
          <aside className="profile-tabs">
            <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>
              Мои заказы
            </button>
            <button className={tab === 'reviews' ? 'active' : ''} onClick={() => setTab('reviews')}>
              Мои отзывы
            </button>
            <button className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>
              Личные данные
            </button>
          </aside>

          <div className="profile-content">
            {tab === 'orders' && (
              <>
                <h2>История заказов</h2>
                {profileError && tab === 'orders' && <div className="alert alert--error">{profileError}</div>}
                {loading ? (
                  <Loader />
                ) : orders.length > 0 ? (
                  <div className="orders-list">
                    {orders.map((order) => (
                      <div key={order._id} className="order-card">
                        <div className="order-card__header">
                          <div>
                            <strong>Заказ #{order._id.slice(-6).toUpperCase()}</strong>
                            <span className="order-card__date">{formatDate(order.createdAt)}</span>
                          </div>
                          <span className={`order-status order-status--${order.status}`}>
                            {ORDER_STATUS[order.status]}
                          </span>
                        </div>
                        <div className="order-card__items">
                          {order.orderItems.map((item, i) => (
                            <div key={i} className="order-card__item">
                              <span>{item.name} × {item.quantity}</span>
                              <span>{formatPrice(item.price * item.quantity)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="order-card__footer">
                          <span>
                            {DELIVERY_METHODS[order.deliveryMethod]?.name} · {getPaymentLabel(order.paymentMethod, order.isPaid)}
                          </span>
                          <strong>{formatPrice(order.totalPrice)}</strong>
                        </div>
                        {order.paymentMethod === 'online' && !order.isPaid && order.status !== 'cancelled' && (
                          <div className="order-card__pay">
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() => handlePayOrder(order._id)}
                              disabled={payingOrderId === order._id}
                            >
                              {payingOrderId === order._id ? 'Переход...' : 'Оплатить через ЮMoney'}
                            </button>
                          </div>
                        )}
                        <div className="order-card__review-hint">
                          {order.orderItems.map((item, i) => (
                            item.product?.slug && (
                              <Link key={i} to={`/tovar/${item.product.slug}`}>
                                Оставить отзыв на «{item.name}»
                              </Link>
                            )
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <h3>У вас пока нет заказов</h3>
                    <Link to="/katalog" className="btn-primary">Перейти в каталог</Link>
                  </div>
                )}
              </>
            )}

            {tab === 'reviews' && (
              <>
                <h2>Оставить отзыв</h2>
                <p className="profile-reviews-desc">Отзыв можно оставить только на товары из ваших заказов.</p>
                {reviewMsg && <div className="alert alert--success">{reviewMsg}</div>}
                {profileError && tab === 'reviews' && <div className="alert alert--error">{profileError}</div>}
                {reviewsLoading ? (
                  <Loader />
                ) : reviewable.length > 0 ? (
                  <div className="profile-reviews">
                    {reviewable.map((item) => (
                      <form
                        key={item.productId}
                        className="profile-review-form"
                        onSubmit={(e) => handleReviewSubmit(e, item.productId)}
                      >
                        <div className="profile-review-form__head">
                          {item.image && <img src={item.image} alt="" />}
                          <div>
                            <strong>{item.name}</strong>
                            <Link to={`/tovar/${item.slug}`}>Открыть товар</Link>
                          </div>
                        </div>
                        <div className="form-group">
                          <label>Оценка</label>
                          <select
                            value={reviewForms[item.productId]?.rating || 5}
                            onChange={(e) => updateReviewForm(item.productId, 'rating', Number(e.target.value))}
                          >
                            {[5, 4, 3, 2, 1].map((r) => (
                              <option key={r} value={r}>{r} ★</option>
                            ))}
                          </select>
                        </div>
                        <div className="form-group">
                          <label>Комментарий</label>
                          <textarea
                            required
                            rows={3}
                            value={reviewForms[item.productId]?.comment || ''}
                            onChange={(e) => updateReviewForm(item.productId, 'comment', e.target.value)}
                            placeholder="Расскажите о вашем опыте..."
                          />
                        </div>
                        <button type="submit" className="btn-primary btn-sm">Отправить отзыв</button>
                      </form>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <h3>Нет товаров для отзыва</h3>
                    <p>Оформите заказ или вы уже оставили отзывы на все купленные товары.</p>
                    <Link to="/katalog" className="btn-primary">Перейти в каталог</Link>
                  </div>
                )}
              </>
            )}

            {tab === 'profile' && (
              <>
                <h2>Личные данные</h2>
                {profileMsg && <div className="alert alert--success">{profileMsg}</div>}
                {profileError && tab === 'profile' && <div className="alert alert--error">{profileError}</div>}
                <form className="profile-form" onSubmit={handleProfileSave}>
                  <div className="form-group">
                    <label>Имя</label>
                    <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input value={userInfo?.email} disabled />
                  </div>
                  <div className="form-group">
                    <label>Телефон</label>
                    <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Адрес</label>
                    <input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Новый пароль (оставьте пустым, если не меняете)</label>
                    <input type="password" value={profile.password} onChange={(e) => setProfile({ ...profile, password: e.target.value })} />
                  </div>
                  <button type="submit" className="btn-primary">Сохранить</button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}

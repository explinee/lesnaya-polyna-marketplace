import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import SEO from '../components/SEO';
import {
  selectCartItems,
  selectCartTotal,
  removeFromCart,
  updateQuantity,
} from '../store/slices/cartSlice';
import { formatPrice, getProductMainImage, onImageError } from '../utils/constants';
import './CartPage.scss';

export default function CartPage() {
  const items = useSelector(selectCartItems);
  const total = useSelector(selectCartTotal);
  const dispatch = useDispatch();

  return (
    <>
      <SEO title="Корзина" description="Ваша корзина покупок в магазине Лесная Поляна" path="/korzina" />

      <div className="page-header">
        <div className="container">
          <h1>Корзина</h1>
          <p>{items.length > 0 ? `${items.length} товаров в корзине` : 'Ваша корзина пуста'}</p>
        </div>
      </div>

      <div className="section">
        <div className="container">
          {items.length > 0 ? (
            <div className="cart-layout">
              <div className="cart-items">
                {items.map((item) => (
                  <div key={item._id} className="cart-item">
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={onImageError}
                    />
                    <div className="cart-item__info">
                      <Link to={`/tovar/${item.slug}`} className="cart-item__name">{item.name}</Link>
                      <span className="cart-item__price">{formatPrice(item.price)}</span>
                    </div>
                    <div className="quantity-control">
                      <button onClick={() => dispatch(updateQuantity({ id: item._id, quantity: item.quantity - 1 }))}>−</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => dispatch(updateQuantity({ id: item._id, quantity: item.quantity + 1 }))}>+</button>
                    </div>
                    <span className="cart-item__total">{formatPrice(item.price * item.quantity)}</span>
                    <button
                      className="cart-item__remove"
                      onClick={() => dispatch(removeFromCart(item._id))}
                      aria-label="Удалить"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div className="cart-summary">
                <h3>Итого</h3>
                <div className="cart-summary__row">
                  <span>Товары ({items.reduce((s, i) => s + i.quantity, 0)} шт.)</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <div className="cart-summary__total">
                  <span>К оплате</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <Link to="/oformlenie" className="btn-primary" style={{ width: '100%', marginTop: 20 }}>
                  Оформить заказ
                </Link>
                <Link to="/katalog" className="cart-summary__continue">← Продолжить покупки</Link>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <img src="/images/categories/ryukzaki.png" alt="" className="empty-state__img" />
              <h3>Корзина пуста</h3>
              <p>Добавьте товары из каталога</p>
              <Link to="/katalog" className="btn-primary" style={{ marginTop: 20 }}>Перейти в каталог</Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

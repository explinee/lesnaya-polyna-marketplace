import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import api from '../api/axios';
import SEO from '../components/SEO';
import Stars from '../components/Stars';
import Loader from '../components/Loader';
import { addToCart } from '../store/slices/cartSlice';
import CategoryIcon from '../components/CategoryIcon';
import { CATEGORIES, formatPrice, formatDate, getProductImages, onImageError } from '../utils/constants';
import './ProductPage.scss';

export default function ProductPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [reviewChecked, setReviewChecked] = useState(false);
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);

  useEffect(() => {
    setLoading(true);
    setActiveImage(0);
    setReviewChecked(false);
    setCanReview(false);
    api.get(`/products/${slug}`)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!data?.product?._id || !userInfo) {
      setReviewChecked(!userInfo);
      setCanReview(false);
      return;
    }

    api.get(`/products/${data.product._id}/review-eligibility`)
      .then((res) => {
        setCanReview(res.data.canReview);
        setReviewChecked(true);
      })
      .catch(() => {
        setCanReview(false);
        setReviewChecked(true);
      });
  }, [data?.product?._id, userInfo]);

  const handleAddToCart = () => {
    if (!data?.product) return;
    dispatch(addToCart({ ...data.product, quantity }));
  };

  const handleReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess(false);
    try {
      const res = await api.post(`/products/${data.product._id}/reviews`, reviewForm);
      setData({ product: res.data.product, reviews: res.data.reviews });
      setReviewForm({ rating: 5, comment: '' });
      setReviewSuccess(true);
      setCanReview(false);
    } catch (err) {
      setReviewError(err.response?.data?.message || 'Ошибка отправки отзыва');
    }
  };

  if (loading) return <Loader />;
  if (!data?.product) {
    return (
      <div className="empty-state">
        <h3>Товар не найден</h3>
        <Link to="/katalog" className="btn-primary">В каталог</Link>
      </div>
    );
  }

  const { product, reviews } = data;
  const category = CATEGORIES[product.category];
  const images = getProductImages(product);
  const userReviewed = reviews.some((r) => r.user?._id === userInfo?._id);

  return (
    <>
      <SEO title={product.name} description={product.description.slice(0, 160)} path={`/tovar/${slug}`} />

      <div className="section product-page">
        <div className="container">
          <div className="breadcrumb">
            <Link to="/">Главная</Link> / <Link to="/katalog">Каталог</Link> / <span>{product.name}</span>
          </div>

          <div className="product-detail">
            <div className="product-detail__gallery">
              <div className="product-detail__main">
                <img
                  src={images[activeImage]}
                  alt={product.name}
                  onError={onImageError}
                />
              </div>
              {images.length > 1 && (
                <div className="product-detail__thumbs">
                  {images.map((src, i) => (
                    <button
                      key={i}
                      type="button"
                      className={i === activeImage ? 'active' : ''}
                      onClick={() => setActiveImage(i)}
                    >
                      <img
                        src={src}
                        alt={`${product.name} — фото ${i + 1}`}
                        onError={onImageError}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="product-detail__info">
              <span className="product-detail__category">
                <CategoryIcon slug={product.category} size="sm" />
                {category?.name}
              </span>
              <h1>{product.name}</h1>
              <div className="product-detail__rating">
                <Stars rating={product.rating} size="lg" />
                <span>{product.rating} ({product.numReviews} отзывов)</span>
              </div>
              <p className="product-detail__price">{formatPrice(product.price)}</p>
              <p className="product-detail__desc">{product.description}</p>

              {product.characteristics?.length > 0 && (
                <div className="product-detail__specs">
                  <h3>Характеристики</h3>
                  <table>
                    <tbody>
                      {product.characteristics.map((c, i) => (
                        <tr key={i}>
                          <td>{c.key}</td>
                          <td>{c.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="product-detail__actions">
                <div className="quantity-control">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
                  <span>{quantity}</span>
                  <button onClick={() => setQuantity(quantity + 1)}>+</button>
                </div>
                <button className="btn-primary" onClick={handleAddToCart}>
                  Добавить в корзину
                </button>
              </div>

              {product.stock > 0 ? (
                <p className="product-detail__stock">✓ В наличии ({product.stock} шт.)</p>
              ) : (
                <p className="product-detail__stock product-detail__stock--out">Нет в наличии</p>
              )}
            </div>
          </div>

          <div className="product-reviews">
            <h2>Отзывы покупателей</h2>

            {userInfo && reviewChecked && canReview && (
              <form className="review-form" onSubmit={handleReview}>
                <h3>Оставить отзыв</h3>
                {reviewError && <div className="alert alert--error">{reviewError}</div>}
                {reviewSuccess && <div className="alert alert--success">Спасибо за отзыв!</div>}
                <div className="form-group">
                  <label>Оценка</label>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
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
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    placeholder="Расскажите о вашем опыте..."
                  />
                </div>
                <button type="submit" className="btn-primary btn-sm">Отправить отзыв</button>
              </form>
            )}

            {!userInfo && (
              <p className="review-login-hint">
                <Link to="/vhod">Войдите</Link>, чтобы оставить отзыв
              </p>
            )}

            {userInfo && reviewChecked && !canReview && !userReviewed && (
              <p className="review-login-hint">
                Отзыв можно оставить только после покупки этого товара
              </p>
            )}

            {reviews.length > 0 ? (
              <div className="reviews-list">
                {reviews.map((r) => (
                  <div key={r._id} className="review-item">
                    <div className="review-item__header">
                      <strong>{r.name}</strong>
                      <Stars rating={r.rating} size="sm" />
                      <span className="review-item__date">{formatDate(r.createdAt)}</span>
                    </div>
                    <p>{r.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-reviews">Пока нет отзывов. Будьте первым!</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import SEO from '../components/SEO';
import ProductCard from '../components/ProductCard';
import Loader from '../components/Loader';
import { CATEGORIES } from '../utils/constants';
import './HomePage.scss';

const BENEFITS = [
  { num: '01', title: 'Быстрая доставка', desc: 'По всей России за 1–7 дней' },
  { num: '02', title: 'Гарантия качества', desc: 'Только проверенные бренды' },
  { num: '03', title: 'Поддержка 24/7', desc: 'Поможем с выбором снаряжения' },
  { num: '04', title: 'Лёгкий возврат', desc: '14 дней без лишних вопросов' },
];

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [blog, setBlog] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/products?featured=true&limit=4'),
      api.get('/blog?limit=3'),
    ])
      .then(([productsRes, blogRes]) => {
        setFeatured(productsRes.data.products);
        setBlog(blogRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SEO description="Лесная Поляна — всё для пикника, туризма и активного отдыха. Широкий ассортимент палаток, мангалов, рюкзаков и аксессуаров." />

      <section className="hero">
        <div className="hero__bg" />
        <div className="hero__grain" />
        <div className="container hero__layout">
          <div className="hero__content">
            <span className="hero__eyebrow">Снаряжение для природы</span>
            <h1>
              Ваш идеальный
              <em> отдых</em>
              <br />начинается здесь
            </h1>
            <p>
              Палатки, мангалы, рюкзаки и всё необходимое для пикников,
              походов и путешествий — с доставкой по всей стране.
            </p>
            <div className="hero__actions">
              <Link to="/katalog" className="btn-primary">Перейти в каталог</Link>
              <Link to="/blog" className="btn-ghost">Читать блог</Link>
            </div>
            <div className="hero__stats">
              <div><strong>500+</strong><span>товаров</span></div>
              <div><strong>12K</strong><span>клиентов</span></div>
              <div><strong>4.9</strong><span>рейтинг</span></div>
            </div>
          </div>
          <div className="hero__visual" aria-hidden="true">
            <div className="hero__orb hero__orb--1" />
            <div className="hero__orb hero__orb--2" />
            <div className="hero__card">
              <img src="/images/logo.png" alt="" className="hero__card-icon" />
              <span className="hero__card-label">Новая коллекция</span>
              <span className="hero__card-title">Весна на природе</span>
            </div>
          </div>
        </div>
      </section>

      <section className="categories-strip">
        <div className="container">
          <div className="section-header">
            <span className="section-label">Каталог</span>
            <h2 className="section-title">Категории товаров</h2>
          </div>
          <div className="categories-strip__grid">
            {Object.entries(CATEGORIES).map(([slug, cat], i) => (
              <Link key={slug} to={`/katalog?category=${slug}`} className="cat-tile">
                <span className="cat-tile__num">{String(i + 1).padStart(2, '0')}</span>
                <div className="cat-tile__icon">
                  <img src={cat.image} alt={cat.name} loading="lazy" />
                </div>
                <h3>{cat.name}</h3>
                <p>{cat.desc}</p>
                <span className="cat-tile__arrow">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section featured-section">
        <div className="container">
          <div className="section-header section-header--center">
            <span className="section-label">Подборка</span>
            <h2 className="section-title">Рекомендуемые товары</h2>
            <p className="section-subtitle">Популярные позиции, которые выбирают наши покупатели</p>
          </div>
          {loading ? (
            <Loader />
          ) : featured.length > 0 ? (
            <div className="grid-products">
              {featured.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          ) : (
            <div className="empty-state">
              <img src="/images/categories/palatki.png" alt="" className="empty-state__img" />
              <h3>Скоро появятся товары</h3>
              <p>Мы готовим для вас лучший ассортимент</p>
            </div>
          )}
          <div className="featured-section__cta">
            <Link to="/katalog" className="btn-outline">Весь каталог →</Link>
          </div>
        </div>
      </section>

      <section className="benefits-band">
        <div className="container">
          <div className="benefits-band__grid">
            {BENEFITS.map((b) => (
              <div key={b.num} className="benefit-item">
                <span className="benefit-item__num">{b.num}</span>
                <h3>{b.title}</h3>
                <p>{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {blog.length > 0 && (
        <section className="section blog-section">
          <div className="container">
            <div className="section-header">
              <span className="section-label">Журнал</span>
              <h2 className="section-title">Блог о природе и отдыхе</h2>
              <p className="section-subtitle">Советы, маршруты и идеи для ваших приключений</p>
            </div>
            <div className="blog-showcase">
              {blog.map((post, i) => (
                <Link
                  key={post._id}
                  to={`/blog/${post.slug}`}
                  className={`blog-tile ${i === 0 ? 'blog-tile--featured' : ''}`}
                >
                  <span className="blog-tile__date">
                    {new Date(post.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                  </span>
                  <h3>{post.title}</h3>
                  <p>{post.excerpt}</p>
                  <span className="blog-tile__link">Читать</span>
                </Link>
              ))}
            </div>
            <div className="blog-section__cta">
              <Link to="/blog" className="btn-outline">Все статьи</Link>
            </div>
          </div>
        </section>
      )}

      <section className="cta-banner">
        <div className="container cta-banner__inner">
          <div>
            <h2>Готовы к приключению?</h2>
            <p>Найдите всё для идеального отдыха на природе</p>
          </div>
          <Link to="/katalog" className="btn-primary">Смотреть каталог</Link>
        </div>
      </section>
    </>
  );
}

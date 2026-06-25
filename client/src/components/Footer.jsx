import { Link } from 'react-router-dom';
import './Footer.scss';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="container footer__grid">
          <div className="footer__brand">
            <Link to="/" className="footer__logo">
              <img src="/images/logo.png" alt="Лесная Поляна" className="footer__logo-img" />
              <span>Лесная Поляна</span>
            </Link>
            <p>Снаряжение для пикников, походов и путешествий. Выбирайте качество — наслаждайтесь природой.</p>
            <div className="footer__social">
              <span>VK</span>
              <span>TG</span>
            </div>
          </div>
          <div className="footer__col">
            <h4>Каталог</h4>
            <ul>
              <li><Link to="/katalog?category=palatki">Палатки</Link></li>
              <li><Link to="/katalog?category=mangaly">Мангалы</Link></li>
              <li><Link to="/katalog?category=ryukzaki">Рюкзаки</Link></li>
              <li><Link to="/katalog?category=spalniki">Спальники</Link></li>
            </ul>
          </div>
          <div className="footer__col">
            <h4>Покупателям</h4>
            <ul>
              <li><Link to="/katalog">Каталог</Link></li>
              <li><Link to="/korzina">Корзина</Link></li>
              <li><Link to="/blog">Блог</Link></li>
              <li><Link to="/kabinet">Личный кабинет</Link></li>
            </ul>
          </div>
          <div className="footer__col">
            <h4>Контакты</h4>
            <ul className="footer__contacts">
              <li><a href="tel:88005553535">8 (800) 555-35-35</a></li>
              <li><a href="mailto:info@lesnaya-polyana.ru">info@lesnaya-polyana.ru</a></li>
              <li>Москва, ул. Лесная, 15</li>
              <li>Пн–Вс: 9:00–21:00</li>
            </ul>
          </div>
        </div>
      </div>
      <div className="footer__bottom">
        <div className="container footer__bottom-inner">
          <p>© {new Date().getFullYear()} Лесная Поляна</p>
          <p>Доставка по всей России</p>
        </div>
      </div>
    </footer>
  );
}

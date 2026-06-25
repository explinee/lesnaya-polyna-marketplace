import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import { selectCartCount } from '../store/slices/cartSlice';
import './Header.scss';

function LogoMark() {
  return (
    <img
      src="/images/logo.png"
      alt="Лесная Поляна"
      className="header__mark"
      width={44}
      height={44}
    />
  );
}

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { userInfo } = useSelector((state) => state.auth);
  const cartCount = useSelector(selectCartCount);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
    closeMenu();
  };

  return (
    <header className="header">
      <div className="header__bar">
        <div className="container header__inner">
          <Link to="/" className="header__logo" onClick={closeMenu}>
            <LogoMark />
            <div className="header__logo-text">
              <span className="header__logo-name">Лесная Поляна</span>
              <span className="header__logo-tag">outdoor & picnic</span>
            </div>
          </Link>

          <nav className={`header__nav ${menuOpen ? 'header__nav--open' : ''}`}>
            <NavLink to="/katalog" onClick={closeMenu}>Каталог</NavLink>
            <NavLink to="/blog" onClick={closeMenu}>Блог</NavLink>
            {userInfo ? (
              <>
                <NavLink to="/kabinet" onClick={closeMenu}>Кабинет</NavLink>
                {userInfo.role === 'admin' && (
                  <NavLink to="/admin" onClick={closeMenu} className="header__nav-admin">Управление</NavLink>
                )}
                <button type="button" className="header__logout" onClick={handleLogout}>Выйти</button>
              </>
            ) : (
              <NavLink to="/vhod" onClick={closeMenu} className="header__nav-login">Войти</NavLink>
            )}
          </nav>

          <div className="header__actions">
            <Link to="/korzina" className="header__cart" aria-label="Корзина" onClick={closeMenu}>
              <span className="header__cart-label">Корзина</span>
              {cartCount > 0 && <span className="header__cart-badge">{cartCount}</span>}
            </Link>
            <button
              type="button"
              className={`header__burger ${menuOpen ? 'header__burger--open' : ''}`}
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Меню"
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

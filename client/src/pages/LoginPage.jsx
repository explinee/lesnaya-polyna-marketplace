import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import api from '../api/axios';
import SEO from '../components/SEO';
import { setCredentials } from '../store/slices/authSlice';
import './AuthPage.scss';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      dispatch(setCredentials(res.data));
      navigate(res.data.role === 'admin' ? '/admin' : '/kabinet');
    } catch (err) {
      setError(err.response?.data?.message || 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title="Вход" path="/vhod" />
      <div className="auth-page">
        <div className="auth-card">
          <h1>Вход</h1>
          <p>Добро пожаловать в Лесную Поляну</p>
          {error && <div className="alert alert--error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Пароль</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Вход...' : 'Войти'}
            </button>
          </form>
          <p className="auth-card__footer">
            Нет аккаунта? <Link to="/registraciya">Зарегистрироваться</Link>
          </p>
        </div>
      </div>
    </>
  );
}

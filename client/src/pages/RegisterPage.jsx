import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import api from '../api/axios';
import SEO from '../components/SEO';
import { setCredentials } from '../store/slices/authSlice';
import './AuthPage.scss';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', passwordConfirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.passwordConfirm) {
      setError('Пароли не совпадают');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/register', {
        name: form.name,
        email: form.email,
        password: form.password,
      });
      dispatch(setCredentials(res.data));
      navigate('/kabinet');
    } catch (err) {
      setError(err.response?.data?.message || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title="Регистрация" path="/registraciya" />
      <div className="auth-page">
        <div className="auth-card">
          <h1>Регистрация</h1>
          <p>Создайте аккаунт для удобных покупок</p>
          {error && <div className="alert alert--error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Имя</label>
              <input name="name" required value={form.name} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input name="email" type="email" required value={form.email} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Пароль</label>
              <input name="password" type="password" required minLength={6} value={form.password} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Подтвердите пароль</label>
              <input name="passwordConfirm" type="password" required value={form.passwordConfirm} onChange={handleChange} />
            </div>
            <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Регистрация...' : 'Зарегистрироваться'}
            </button>
          </form>
          <p className="auth-card__footer">
            Уже есть аккаунт? <Link to="/vhod">Войти</Link>
          </p>
        </div>
      </div>
    </>
  );
}

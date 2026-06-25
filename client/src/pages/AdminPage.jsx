import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import SEO from '../components/SEO';
import { AdminRoute } from '../components/ProtectedRoute';
import Loader from '../components/Loader';
import { CATEGORIES, ORDER_STATUS, formatPrice, formatDate, getProductMainImage, onImageError } from '../utils/constants';
import './AdminPage.scss';

const emptyProduct = {
  name: '',
  description: '',
  price: '',
  category: 'palatki',
  stock: '',
  images: [],
  featured: false,
  characteristics: [{ key: '', value: '' }],
};

const emptyBlogPost = {
  title: '',
  excerpt: '',
  content: '',
  author: 'Редакция Лесной Поляны',
  image: '',
  tags: '',
};

function AdminContent() {
  const [tab, setTab] = useState('stats');
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [blogPosts, setBlogPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [blogForm, setBlogForm] = useState(emptyBlogPost);
  const [editingId, setEditingId] = useState(null);
  const [editingBlogId, setEditingBlogId] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [existingImages, setExistingImages] = useState([]);
  const [newImageFiles, setNewImageFiles] = useState([]);
  const [newImagePreviews, setNewImagePreviews] = useState([]);
  const [blogImageFile, setBlogImageFile] = useState(null);
  const [blogImagePreview, setBlogImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [blogSubmitting, setBlogSubmitting] = useState(false);
  const fileInputRef = useRef(null);
  const blogImageInputRef = useRef(null);

  const resetImageState = () => {
    setExistingImages([]);
    setNewImageFiles([]);
    newImagePreviews.forEach((url) => URL.revokeObjectURL(url));
    setNewImagePreviews([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetProductForm = () => {
    setProductForm(emptyProduct);
    setEditingId(null);
    resetImageState();
  };

  const resetBlogForm = () => {
    setBlogForm(emptyBlogPost);
    setEditingBlogId(null);
    if (blogImagePreview) URL.revokeObjectURL(blogImagePreview);
    setBlogImageFile(null);
    setBlogImagePreview('');
    if (blogImageInputRef.current) blogImageInputRef.current.value = '';
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, productsRes, ordersRes, blogRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/products'),
        api.get('/admin/orders'),
        api.get('/admin/blog'),
      ]);
      setStats(statsRes.data);
      setProducts(productsRes.data);
      setOrders(ordersRes.data);
      setBlogPosts(blogRes.data);
    } catch {
      setError('Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const validateImageFile = (file) => {
    const ext = file.name.toLowerCase().match(/\.(png|jpe?g)$/);
    if (!ext) {
      return 'Допустимые форматы: PNG, JPG, JPEG';
    }
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', ''];
    if (file.type && !allowed.includes(file.type)) {
      return 'Допустимые форматы: PNG, JPG, JPEG';
    }
    if (file.size > 5 * 1024 * 1024) {
      return 'Размер каждого файла не более 5 МБ';
    }
    return null;
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const validFiles = [];
    const previews = [];

    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        setError(err);
        return;
      }
      validFiles.push(file);
      previews.push(URL.createObjectURL(file));
    }

    const total = existingImages.length + newImageFiles.length + validFiles.length;
    if (total > 10) {
      setError('Максимум 10 фотографий на товар');
      previews.forEach((url) => URL.revokeObjectURL(url));
      return;
    }

    setError('');
    setNewImageFiles((prev) => [...prev, ...validFiles]);
    setNewImagePreviews((prev) => [...prev, ...previews]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const removeNewImage = (index) => {
    URL.revokeObjectURL(newImagePreviews[index]);
    setNewImageFiles((prev) => prev.filter((_, i) => i !== index));
    setNewImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadImages = async (files) => {
    if (!files.length) return [];
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    const res = await api.post('/admin/upload/multiple', formData);
    return res.data.images;
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    setSubmitting(true);

    try {
      const uploaded = await uploadImages(newImageFiles);
      const images = [...existingImages, ...uploaded];

      if (!images.length) {
        setError('Добавьте хотя бы одно фото товара');
        setSubmitting(false);
        return;
      }

      const data = {
        ...productForm,
        images,
        price: Number(productForm.price),
        stock: Number(productForm.stock) || 0,
        characteristics: productForm.characteristics.filter((c) => c.key && c.value),
      };
      delete data.image;

      if (editingId) {
        await api.put(`/admin/products/${editingId}`, data);
        setMsg('Товар обновлён');
      } else {
        await api.post('/admin/products', data);
        setMsg('Товар добавлен');
      }
      resetProductForm();
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Ошибка сохранения');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (product) => {
    setEditingId(product._id);
    const images = product.images?.length ? product.images : product.image ? [product.image] : [];
    setProductForm({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      stock: product.stock,
      images,
      featured: product.featured,
      characteristics: product.characteristics?.length
        ? product.characteristics
        : [{ key: '', value: '' }],
    });
    resetImageState();
    setExistingImages(images);
    setTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!confirm('Удалить этот товар?')) return;
    try {
      await api.delete(`/admin/products/${id}`);
      setMsg('Товар удалён');
      loadData();
    } catch {
      setError('Ошибка удаления');
    }
  };

  const handleOrderStatus = async (id, status) => {
    try {
      const res = await api.put(`/admin/orders/${id}/status`, { status });
      setOrders((prev) => prev.map((o) => (o._id === id ? res.data : o)));
      if (tab === 'stats') {
        const statsRes = await api.get('/admin/stats');
        setStats(statsRes.data);
      }
    } catch {
      setError('Ошибка обновления статуса');
    }
  };

  const addCharacteristic = () => {
    setProductForm({
      ...productForm,
      characteristics: [...productForm.characteristics, { key: '', value: '' }],
    });
  };

  const updateCharacteristic = (index, field, value) => {
    const chars = [...productForm.characteristics];
    chars[index][field] = value;
    setProductForm({ ...productForm, characteristics: chars });
  };

  const uploadBlogImage = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await api.post('/admin/upload', formData);
    return res.data.image;
  };

  const handleBlogImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const err = validateImageFile(file);
    if (err) {
      setError(err);
      return;
    }

    setError('');
    if (blogImagePreview) URL.revokeObjectURL(blogImagePreview);
    setBlogImageFile(file);
    setBlogImagePreview(URL.createObjectURL(file));
    if (blogImageInputRef.current) blogImageInputRef.current.value = '';
  };

  const removeBlogImage = () => {
    if (blogImagePreview) URL.revokeObjectURL(blogImagePreview);
    setBlogImageFile(null);
    setBlogImagePreview('');
    setBlogForm({ ...blogForm, image: '' });
    if (blogImageInputRef.current) blogImageInputRef.current.value = '';
  };

  const handleBlogSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    setBlogSubmitting(true);

    try {
      let image = blogForm.image;
      if (blogImageFile) {
        image = await uploadBlogImage(blogImageFile);
      }

      const data = {
        title: blogForm.title,
        excerpt: blogForm.excerpt,
        content: blogForm.content,
        author: blogForm.author,
        image: image || undefined,
        tags: blogForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };

      if (editingBlogId) {
        await api.put(`/admin/blog/${editingBlogId}`, data);
        setMsg('Статья обновлена');
      } else {
        await api.post('/admin/blog', data);
        setMsg('Статья опубликована');
      }
      resetBlogForm();
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Ошибка сохранения статьи');
    } finally {
      setBlogSubmitting(false);
    }
  };

  const handleEditBlog = (post) => {
    setEditingBlogId(post._id);
    setBlogForm({
      title: post.title,
      excerpt: post.excerpt,
      content: post.content,
      author: post.author || 'Редакция Лесной Поляны',
      image: post.image || '',
      tags: post.tags?.join(', ') || '',
    });
    if (blogImagePreview) URL.revokeObjectURL(blogImagePreview);
    setBlogImageFile(null);
    setBlogImagePreview('');
    if (blogImageInputRef.current) blogImageInputRef.current.value = '';
    setTab('blog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteBlog = async (id) => {
    if (!confirm('Удалить эту статью?')) return;
    try {
      await api.delete(`/admin/blog/${id}`);
      setMsg('Статья удалена');
      if (editingBlogId === id) resetBlogForm();
      loadData();
    } catch {
      setError('Ошибка удаления статьи');
    }
  };

  if (loading && !stats) return <Loader />;

  return (
    <>
      <SEO title="Панель управления" />

      <div className="page-header">
        <div className="container">
          <h1>Панель управления</h1>
          <p>Управление товарами, заказами и блогом</p>
        </div>
      </div>

      <div className="section admin-page">
        <div className="container">
          {msg && <div className="alert alert--success">{msg}</div>}
          {error && <div className="alert alert--error">{error}</div>}

          <div className="admin-tabs">
            {[
              ['stats', 'Статистика'],
              ['products', 'Товары'],
              ['orders', 'Заказы'],
              ['blog', 'Блог'],
            ].map(([key, label]) => (
              <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
                {label}
              </button>
            ))}
          </div>

          {tab === 'stats' && stats && (
            <div className="admin-stats">
              <div className="stats-cards">
                <div className="stat-card">
                  <span className="stat-card__value">{stats.totalOrders}</span>
                  <span className="stat-card__label">Заказов</span>
                </div>
                <div className="stat-card">
                  <span className="stat-card__value">{formatPrice(stats.totalRevenue)}</span>
                  <span className="stat-card__label">Выручка</span>
                </div>
                <div className="stat-card">
                  <span className="stat-card__value">{stats.totalProducts}</span>
                  <span className="stat-card__label">Товаров</span>
                </div>
              </div>

              {stats.monthlySales?.length > 0 && (
                <div className="stats-chart">
                  <h3>Продажи по месяцам</h3>
                  <div className="stats-bars">
                    {stats.monthlySales.map((m) => {
                      const maxRev = Math.max(...stats.monthlySales.map((s) => s.revenue));
                      const height = maxRev ? (m.revenue / maxRev) * 100 : 0;
                      return (
                        <div key={m._id} className="stats-bar">
                          <div className="stats-bar__fill" style={{ height: `${height}%` }} />
                          <span className="stats-bar__label">{m._id}</span>
                          <span className="stats-bar__value">{formatPrice(m.revenue)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="stats-recent">
                <h3>Последние заказы</h3>
                {stats.recentOrders?.map((o) => (
                  <div key={o._id} className="stats-recent__item">
                    <span>#{o._id.slice(-6).toUpperCase()} — {o.user?.name}</span>
                    <span>{formatPrice(o.totalPrice)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className="admin-products">
              <form className="admin-form" onSubmit={handleProductSubmit}>
                <h3>{editingId ? 'Редактировать товар' : 'Добавить товар'}</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label>Название *</label>
                    <input required value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Категория *</label>
                    <select value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}>
                      {Object.entries(CATEGORIES).map(([k, v]) => (
                        <option key={k} value={k}>{v.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Описание *</label>
                  <textarea required value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Цена, ₽ *</label>
                    <input type="number" required min="0" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>На складе</label>
                    <input type="number" min="0" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Фотографии товара {!editingId && '*'}</label>
                  <div className="image-upload">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                      multiple
                      onChange={handleImageChange}
                      className="image-upload__input"
                      id="product-images"
                    />
                    <label htmlFor="product-images" className="image-upload__btn btn-outline">
                      Добавить фото
                    </label>
                    <span className="image-upload__hint">PNG, JPG, JPEG — до 5 МБ, максимум 10 фото</span>
                  </div>
                  {(existingImages.length > 0 || newImagePreviews.length > 0) && (
                    <div className="image-upload__grid">
                      {existingImages.map((src, i) => (
                        <div key={`ex-${i}`} className="image-upload__thumb">
                          <img src={src} alt="" />
                          <button type="button" onClick={() => removeExistingImage(i)} aria-label="Удалить">✕</button>
                        </div>
                      ))}
                      {newImagePreviews.map((src, i) => (
                        <div key={`new-${i}`} className="image-upload__thumb image-upload__thumb--new">
                          <img src={src} alt="" />
                          <button type="button" onClick={() => removeNewImage(i)} aria-label="Удалить">✕</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={productForm.featured}
                      onChange={(e) => setProductForm({ ...productForm, featured: e.target.checked })}
                    />
                    {' '}Рекомендуемый товар (на главной)
                  </label>
                </div>
                <div className="form-group">
                  <label>Характеристики</label>
                  {productForm.characteristics.map((c, i) => (
                    <div key={i} className="char-row">
                      <input placeholder="Название" value={c.key} onChange={(e) => updateCharacteristic(i, 'key', e.target.value)} />
                      <input placeholder="Значение" value={c.value} onChange={(e) => updateCharacteristic(i, 'value', e.target.value)} />
                    </div>
                  ))}
                  <button type="button" className="btn-outline btn-sm" onClick={addCharacteristic}>+ Характеристика</button>
                </div>
                <div className="admin-form__actions">
                  <button type="submit" className="btn-primary" disabled={submitting}>
                    {submitting ? 'Сохранение...' : editingId ? 'Сохранить' : 'Добавить товар'}
                  </button>
                  {editingId && (
                    <button type="button" className="btn-outline" onClick={resetProductForm}>
                      Отмена
                    </button>
                  )}
                </div>
              </form>

              <div className="admin-table-wrap">
                <h3>Список товаров ({products.length})</h3>
                {products.length > 0 ? (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Товар</th>
                        <th>Категория</th>
                        <th>Цена</th>
                        <th>Склад</th>
                        <th>Действия</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((p) => (
                        <tr key={p._id}>
                          <td>
                            <div className="admin-table__product">
                              <img src={getProductMainImage(p)} alt="" onError={onImageError} />
                              {p.name}
                            </div>
                          </td>
                          <td>{CATEGORIES[p.category]?.name}</td>
                          <td>{formatPrice(p.price)}</td>
                          <td>{p.stock}</td>
                          <td className="admin-table__actions">
                            <button onClick={() => handleEdit(p)}>Изменить</button>
                            <button className="danger" onClick={() => handleDelete(p._id)}>Удалить</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="admin-empty">Товаров пока нет. Добавьте первый товар через форму выше.</p>
                )}
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="admin-orders">
              {orders.length > 0 ? (
                orders.map((order) => (
                  <div key={order._id} className="admin-order-card">
                    <div className="admin-order-card__header">
                      <div>
                        <strong>#{order._id.slice(-6).toUpperCase()}</strong>
                        <span>{order.user?.name} ({order.user?.email})</span>
                        <span>{formatDate(order.createdAt)}</span>
                      </div>
                      <select
                        value={order.status}
                        onChange={(e) => handleOrderStatus(order._id, e.target.value)}
                      >
                        {Object.entries(ORDER_STATUS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div className="admin-order-card__items">
                      {order.orderItems.map((item, i) => (
                        <span key={i}>{item.name} × {item.quantity}</span>
                      ))}
                    </div>
                    <div className="admin-order-card__footer">
                      <span>{order.shippingAddress?.city}, {order.shippingAddress?.address}</span>
                      <strong>{formatPrice(order.totalPrice)}</strong>
                    </div>
                  </div>
                ))
              ) : (
                <p className="admin-empty">Заказов пока нет</p>
              )}
            </div>
          )}

          {tab === 'blog' && (
            <div className="admin-blog">
              <form className="admin-form" onSubmit={handleBlogSubmit}>
                <h3>{editingBlogId ? 'Редактировать статью' : 'Добавить статью'}</h3>
                <div className="form-group">
                  <label>Заголовок *</label>
                  <input
                    required
                    value={blogForm.title}
                    onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Краткое описание *</label>
                  <textarea
                    required
                    rows={3}
                    maxLength={500}
                    value={blogForm.excerpt}
                    onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                    placeholder="Короткий анонс для списка статей"
                  />
                </div>
                <div className="form-group">
                  <label>Текст статьи *</label>
                  <textarea
                    required
                    rows={12}
                    value={blogForm.content}
                    onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                    placeholder="Можно использовать HTML: <p>, <h2>, <ul>, <li>..."
                    className="admin-form__content"
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Автор</label>
                    <input
                      value={blogForm.author}
                      onChange={(e) => setBlogForm({ ...blogForm, author: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Теги</label>
                    <input
                      value={blogForm.tags}
                      onChange={(e) => setBlogForm({ ...blogForm, tags: e.target.value })}
                      placeholder="пикник, советы, природа"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Обложка статьи</label>
                  <div className="image-upload">
                    <input
                      ref={blogImageInputRef}
                      type="file"
                      accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                      onChange={handleBlogImageChange}
                      className="image-upload__input"
                      id="blog-image"
                    />
                    <label htmlFor="blog-image" className="image-upload__btn btn-outline">
                      Загрузить обложку
                    </label>
                    <span className="image-upload__hint">PNG, JPG, JPEG — до 5 МБ</span>
                  </div>
                  {(blogForm.image || blogImagePreview) && (
                    <div className="image-upload__grid image-upload__grid--single">
                      <div className="image-upload__thumb">
                        <img src={blogImagePreview || blogForm.image} alt="" />
                        <button type="button" onClick={removeBlogImage} aria-label="Удалить">✕</button>
                      </div>
                    </div>
                  )}
                </div>
                <div className="admin-form__actions">
                  <button type="submit" className="btn-primary" disabled={blogSubmitting}>
                    {blogSubmitting ? 'Сохранение...' : editingBlogId ? 'Сохранить' : 'Опубликовать'}
                  </button>
                  {editingBlogId && (
                    <button type="button" className="btn-outline" onClick={resetBlogForm}>
                      Отмена
                    </button>
                  )}
                </div>
              </form>

              <div className="admin-table-wrap">
                <h3>Статьи блога ({blogPosts.length})</h3>
                {blogPosts.length > 0 ? (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Статья</th>
                        <th>Автор</th>
                        <th>Дата</th>
                        <th>Действия</th>
                      </tr>
                    </thead>
                    <tbody>
                      {blogPosts.map((post) => (
                        <tr key={post._id}>
                          <td>
                            <div className="admin-table__product admin-table__blog">
                              {post.image && <img src={post.image} alt="" />}
                              <div>
                                <strong>{post.title}</strong>
                                <span className="admin-table__excerpt">{post.excerpt}</span>
                              </div>
                            </div>
                          </td>
                          <td>{post.author}</td>
                          <td>{formatDate(post.createdAt)}</td>
                          <td className="admin-table__actions">
                            <Link to={`/blog/${post.slug}`} target="_blank" rel="noreferrer">
                              Открыть
                            </Link>
                            <button onClick={() => handleEditBlog(post)}>Изменить</button>
                            <button className="danger" onClick={() => handleDeleteBlog(post._id)}>Удалить</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="admin-empty">Статей пока нет. Добавьте первую через форму выше.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function AdminPage() {
  return (
    <AdminRoute>
      <AdminContent />
    </AdminRoute>
  );
}

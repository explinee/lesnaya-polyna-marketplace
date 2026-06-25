import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import SEO from '../components/SEO';
import ProductCard from '../components/ProductCard';
import Loader from '../components/Loader';
import { CATEGORIES } from '../utils/constants';
import CategoryIcon from '../components/CategoryIcon';
import './CatalogPage.scss';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = searchParams.get('page') || '1';

  const [filters, setFilters] = useState({ search, minPrice, maxPrice, minRating });

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (minRating) params.set('minRating', minRating);
    params.set('sort', sort);
    params.set('page', page);
    params.set('limit', '12');

    api.get(`/products?${params}`)
      .then((res) => {
        setProducts(res.data.products);
        setTotal(res.data.total);
        setPages(res.data.pages);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, category, minPrice, maxPrice, minRating, sort, page]);

  const applyFilters = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (filters.search) params.set('search', filters.search);
    else params.delete('search');
    if (filters.minPrice) params.set('minPrice', filters.minPrice);
    else params.delete('minPrice');
    if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
    else params.delete('maxPrice');
    if (filters.minRating) params.set('minRating', filters.minRating);
    else params.delete('minRating');
    params.set('page', '1');
    setSearchParams(params);
  };

  const setCategory = (cat) => {
    const params = new URLSearchParams(searchParams);
    if (cat) params.set('category', cat);
    else params.delete('category');
    params.set('page', '1');
    setSearchParams(params);
  };

  const setSort = (val) => {
    const params = new URLSearchParams(searchParams);
    params.set('sort', val);
    setSearchParams(params);
  };

  const categoryName = category ? CATEGORIES[category]?.name : null;

  return (
    <>
      <SEO
        title={categoryName ? categoryName : 'Каталог товаров'}
        description="Каталог товаров для пикника и туризма — палатки, мангалы, рюкзаки, спальники и аксессуары"
        path="/katalog"
      />

      <div className="page-header">
        <div className="container">
          <h1>{categoryName || 'Каталог товаров'}</h1>
          <p>{total > 0 ? `Найдено ${total} товаров` : 'Выберите товары для вашего отдыха'}</p>
        </div>
      </div>

      <div className="section catalog-page">
        <div className="container catalog-layout">
          <aside className="catalog-filters">
            <h3>Фильтры</h3>

            <form onSubmit={applyFilters}>
              <div className="form-group">
                <label>Поиск</label>
                <input
                  type="text"
                  placeholder="Название или описание..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Цена от, ₽</label>
                <input
                  type="number"
                  min="0"
                  value={filters.minPrice}
                  onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Цена до, ₽</label>
                <input
                  type="number"
                  min="0"
                  value={filters.maxPrice}
                  onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Мин. рейтинг</label>
                <select
                  value={filters.minRating}
                  onChange={(e) => setFilters({ ...filters, minRating: e.target.value })}
                >
                  <option value="">Любой</option>
                  <option value="3">от 3 ★</option>
                  <option value="4">от 4 ★</option>
                  <option value="4.5">от 4.5 ★</option>
                </select>
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Применить</button>
            </form>

            <div className="catalog-filters__categories">
              <h4>Категории</h4>
              <button
                className={!category ? 'active' : ''}
                onClick={() => setCategory('')}
              >
                Все товары
              </button>
              {Object.entries(CATEGORIES).map(([slug, cat]) => (
                <button
                  key={slug}
                  className={`catalog-filters__cat ${category === slug ? 'active' : ''}`}
                  onClick={() => setCategory(slug)}
                >
                  <CategoryIcon category={cat} size="sm" />
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>
          </aside>

          <div className="catalog-main">
            <div className="catalog-toolbar">
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="newest">Сначала новые</option>
                <option value="price-asc">Цена: по возрастанию</option>
                <option value="price-desc">Цена: по убыванию</option>
                <option value="rating">По рейтингу</option>
              </select>
            </div>

            {loading ? (
              <Loader />
            ) : products.length > 0 ? (
              <>
                <div className="grid-products">
                  {products.map((p) => <ProductCard key={p._id} product={p} />)}
                </div>
                {pages > 1 && (
                  <div className="pagination">
                    {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        className={String(p) === page ? 'active' : ''}
                        onClick={() => {
                          const params = new URLSearchParams(searchParams);
                          params.set('page', String(p));
                          setSearchParams(params);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state">
                <h3>Товары не найдены</h3>
                <p>Попробуйте изменить параметры поиска</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

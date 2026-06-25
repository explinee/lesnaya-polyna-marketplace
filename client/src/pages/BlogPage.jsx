import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import SEO from '../components/SEO';
import Loader from '../components/Loader';
import { formatDate } from '../utils/constants';
import './BlogPage.scss';

export default function BlogPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/blog')
      .then((res) => setPosts(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SEO
        title="Блог"
        description="Советы и рекомендации по пикникам, походам и активному отдыху на природе"
        path="/blog"
      />

      <div className="page-header">
        <div className="container">
          <h1>Блог</h1>
          <p>Советы и рекомендации для отдыха на природе</p>
        </div>
      </div>

      <div className="section">
        <div className="container">
          {loading ? (
            <Loader />
          ) : posts.length > 0 ? (
            <div className="blog-list">
              {posts.map((post) => (
                <Link key={post._id} to={`/blog/${post.slug}`} className="blog-list-item">
                  <div className="blog-list-item__content">
                    <span className="blog-list-item__date">{formatDate(post.createdAt)}</span>
                    <h2>{post.title}</h2>
                    <p>{post.excerpt}</p>
                    <div className="blog-list-item__tags">
                      {post.tags?.map((tag) => (
                        <span key={tag} className="badge">{tag}</span>
                      ))}
                    </div>
                  </div>
                  <span className="blog-list-item__arrow">→</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>Статей пока нет</h3>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

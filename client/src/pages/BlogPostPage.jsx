import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import SEO from '../components/SEO';
import Loader from '../components/Loader';
import { formatDate } from '../utils/constants';
import './BlogPostPage.scss';

export default function BlogPostPage() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/blog/${slug}`)
      .then((res) => setPost(res.data))
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <Loader />;
  if (!post) {
    return (
      <div className="empty-state">
        <h3>Статья не найдена</h3>
        <Link to="/blog" className="btn-primary">К блогу</Link>
      </div>
    );
  }

  return (
    <>
      <SEO title={post.title} description={post.excerpt} path={`/blog/${slug}`} />

      <article className="blog-post">
        <div className="container blog-post__inner">
          <div className="breadcrumb">
            <Link to="/">Главная</Link> / <Link to="/blog">Блог</Link> / <span>{post.title}</span>
          </div>
          <header className="blog-post__header">
            <span className="blog-post__date">{formatDate(post.createdAt)}</span>
            <h1>{post.title}</h1>
            <p className="blog-post__author">{post.author}</p>
            {post.tags?.length > 0 && (
              <div className="blog-post__tags">
                {post.tags.map((tag) => <span key={tag} className="badge">{tag}</span>)}
              </div>
            )}
          </header>
          <div
            className="blog-post__content"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />
          <Link to="/blog" className="btn-outline">← Все статьи</Link>
        </div>
      </article>
    </>
  );
}

import express from 'express';
import BlogPost from '../models/BlogPost.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const limit = Number(req.query.limit) || 10;
    const posts = await BlogPost.find().sort({ createdAt: -1 }).limit(limit);
    res.json(posts);
  } catch {
    res.status(500).json({ message: 'Ошибка загрузки статей' });
  }
});

router.get('/:slug', async (req, res) => {
  try {
    const post = await BlogPost.findOne({ slug: req.params.slug });
    if (!post) return res.status(404).json({ message: 'Статья не найдена' });
    res.json(post);
  } catch {
    res.status(500).json({ message: 'Ошибка загрузки статьи' });
  }
});

export default router;

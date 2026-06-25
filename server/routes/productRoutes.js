import express from 'express';
import { body, query, validationResult } from 'express-validator';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import { protect } from '../middleware/auth.js';
import { calcAverageRating, userHasOrderedProduct } from '../utils/helpers.js';

const router = express.Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }
  next();
};

const categoryLabels = {
  palatki: 'Палатки',
  mangaly: 'Мангалы и грили',
  posuda: 'Посуда и термосы',
  ryukzaki: 'Рюкзаки',
  spalniki: 'Спальники',
  aksessuary: 'Аксессуары',
};

router.get('/categories', (req, res) => {
  res.json(
    Object.entries(categoryLabels).map(([slug, name]) => ({ slug, name }))
  );
});

router.get(
  '/',
  [
    query('search').optional().trim().isLength({ max: 200 }),
    query('category').optional().trim(),
    query('minPrice').optional().isFloat({ min: 0 }),
    query('maxPrice').optional().isFloat({ min: 0 }),
    query('minRating').optional().isFloat({ min: 0, max: 5 }),
    query('sort').optional().isIn(['price-asc', 'price-desc', 'rating', 'newest']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('featured').optional().isBoolean(),
  ],
  validate,
  async (req, res) => {
    try {
      const filter = {};
      const {
        search,
        category,
        minPrice,
        maxPrice,
        minRating,
        sort = 'newest',
        page = 1,
        limit = 12,
        featured,
      } = req.query;

      if (search) filter.$text = { $search: search };
      if (category) filter.category = category;
      if (featured === 'true') filter.featured = true;

      if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice) filter.price.$gte = Number(minPrice);
        if (maxPrice) filter.price.$lte = Number(maxPrice);
      }
      if (minRating) filter.rating = { $gte: Number(minRating) };

      const sortMap = {
        'price-asc': { price: 1 },
        'price-desc': { price: -1 },
        rating: { rating: -1 },
        newest: { createdAt: -1 },
      };

      const skip = (Number(page) - 1) * Number(limit);
      const [products, total] = await Promise.all([
        Product.find(filter).sort(sortMap[sort]).skip(skip).limit(Number(limit)),
        Product.countDocuments(filter),
      ]);

      res.json({
        products,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
        total,
      });
    } catch {
      res.status(500).json({ message: 'Ошибка загрузки товаров' });
    }
  }
);

router.get('/:slug', async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug });
    if (!product) return res.status(404).json({ message: 'Товар не найден' });

    const reviews = await Review.find({ product: product._id })
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    res.json({ product, reviews });
  } catch {
    res.status(500).json({ message: 'Ошибка загрузки товара' });
  }
});

router.get('/:id/review-eligibility', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Товар не найден' });

    const [purchased, existing] = await Promise.all([
      userHasOrderedProduct(req.user._id, product._id),
      Review.findOne({ product: product._id, user: req.user._id }),
    ]);

    res.json({
      canReview: purchased && !existing,
      purchased,
      reviewed: Boolean(existing),
    });
  } catch {
    res.status(500).json({ message: 'Ошибка проверки возможности отзыва' });
  }
});

router.post(
  '/:id/reviews',
  protect,
  [
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Рейтинг от 1 до 5'),
    body('comment').trim().notEmpty().withMessage('Напишите отзыв').isLength({ max: 2000 }),
  ],
  validate,
  async (req, res) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ message: 'Товар не найден' });

      const existing = await Review.findOne({ product: product._id, user: req.user._id });
      if (existing) {
        return res.status(400).json({ message: 'Вы уже оставили отзыв на этот товар' });
      }

      const purchased = await userHasOrderedProduct(req.user._id, product._id);
      if (!purchased) {
        return res.status(403).json({ message: 'Отзыв можно оставить только после покупки товара' });
      }

      await Review.create({
        product: product._id,
        user: req.user._id,
        name: req.user.name,
        rating: req.body.rating,
        comment: req.body.comment,
      });

      const allReviews = await Review.find({ product: product._id });
      const { rating, numReviews } = calcAverageRating(allReviews);
      product.rating = rating;
      product.numReviews = numReviews;
      await product.save();

      const reviews = await Review.find({ product: product._id })
        .populate('user', 'name')
        .sort({ createdAt: -1 });

      res.status(201).json({ reviews, product });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({ message: 'Вы уже оставили отзыв на этот товар' });
      }
      res.status(500).json({ message: 'Ошибка добавления отзыва' });
    }
  }
);

export { categoryLabels };
export default router;

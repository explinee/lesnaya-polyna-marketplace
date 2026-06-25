import express from 'express';
import { body, validationResult } from 'express-validator';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import BlogPost from '../models/BlogPost.js';
import { protect, admin } from '../middleware/auth.js';
import { uploadProductImage } from '../middleware/upload.js';
import { slugify, calcAverageRating, normalizeProductImages } from '../utils/helpers.js';
import { sanitizeHtml } from '../utils/sanitize.js';
import { optimizeUploadedImage, optimizeUploadedFiles } from '../utils/optimizeImage.js';
import { restoreOrderStock } from '../utils/orderHelpers.js';

const router = express.Router();
router.use(protect, admin);

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }
  next();
};

router.get('/stats', async (req, res) => {
  try {
    const [totalOrders, totalRevenue, totalProducts, recentOrders] = await Promise.all([
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } },
      ]),
      Product.countDocuments(),
      Order.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const ordersByStatus = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const monthlySales = await Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 6)) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$totalPrice' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      totalOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
      totalProducts,
      ordersByStatus,
      monthlySales,
      recentOrders,
    });
  } catch {
    res.status(500).json({ message: 'Ошибка загрузки статистики' });
  }
});

router.get('/products', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch {
    res.status(500).json({ message: 'Ошибка загрузки товаров' });
  }
});

router.post('/upload', (req, res) => {
  uploadProductImage.single('image')(req, res, async (err) => {
    if (err) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Размер файла не более 5 МБ'
          : err.message;
      return res.status(400).json({ message });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Выберите файл изображения' });
    }
    try {
      await optimizeUploadedImage(req.file.path);
      res.json({ image: `/uploads/${req.file.filename}` });
    } catch {
      res.status(500).json({ message: 'Ошибка обработки изображения' });
    }
  });
});

router.post('/upload/multiple', (req, res) => {
  uploadProductImage.array('images', 10)(req, res, async (err) => {
    if (err) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Размер каждого файла не более 5 МБ'
          : err.message;
      return res.status(400).json({ message });
    }
    if (!req.files?.length) {
      return res.status(400).json({ message: 'Выберите файлы изображений' });
    }
    try {
      await optimizeUploadedFiles(req.files);
      res.json({ images: req.files.map((f) => `/uploads/${f.filename}`) });
    } catch {
      res.status(500).json({ message: 'Ошибка обработки изображений' });
    }
  });
});

router.post(
  '/products',
  [
    body('name').trim().notEmpty().withMessage('Введите название'),
    body('description').trim().notEmpty(),
    body('price').isFloat({ min: 0 }),
    body('category').isIn(['palatki', 'mangaly', 'posuda', 'ryukzaki', 'spalniki', 'aksessuary']),
    body('stock').optional().isInt({ min: 0 }),
  ],
  validate,
  async (req, res) => {
    try {
      const baseSlug = slugify(req.body.name);
      let slug = baseSlug;
      let counter = 1;
      while (await Product.findOne({ slug })) {
        slug = `${baseSlug}-${counter++}`;
      }

      const { images, image } = normalizeProductImages(req.body);

      const product = await Product.create({
        ...req.body,
        slug,
        images,
        image,
      });
      res.status(201).json(product);
    } catch {
      res.status(500).json({ message: 'Ошибка создания товара' });
    }
  }
);

router.put('/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Товар не найден' });

    const fields = ['name', 'description', 'price', 'category', 'stock', 'featured', 'characteristics'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) product[f] = req.body[f];
    });

    if (req.body.images !== undefined || req.body.image !== undefined) {
      const { images, image } = normalizeProductImages(req.body);
      product.images = images;
      product.image = image;
    }

    if (req.body.name && req.body.name !== product.name) {
      const baseSlug = slugify(req.body.name);
      let slug = baseSlug;
      let counter = 1;
      while (await Product.findOne({ slug, _id: { $ne: product._id } })) {
        slug = `${baseSlug}-${counter++}`;
      }
      product.slug = slug;
    }

    await product.save();
    res.json(product);
  } catch {
    res.status(500).json({ message: 'Ошибка обновления товара' });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Товар не найден' });
    res.json({ message: 'Товар удалён' });
  } catch {
    res.status(500).json({ message: 'Ошибка удаления товара' });
  }
});

router.get('/orders', async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch {
    res.status(500).json({ message: 'Ошибка загрузки заказов' });
  }
});

router.put('/orders/:id/status', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Заказ не найден' });

    const prevStatus = order.status;
    const validStatuses = ['new', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(req.body.status)) {
      return res.status(400).json({ message: 'Некорректный статус' });
    }

    order.status = req.body.status;
    if (req.body.status === 'delivered') order.deliveredAt = new Date();

    if (req.body.status === 'cancelled' && prevStatus !== 'cancelled') {
      await restoreOrderStock(order);
      if (!order.isPaid) order.paymentStatus = 'failed';
    }

    await order.save();
    res.json(order);
  } catch {
    res.status(500).json({ message: 'Ошибка обновления заказа' });
  }
});

router.get('/blog', async (req, res) => {
  try {
    const posts = await BlogPost.find().sort({ createdAt: -1 });
    res.json(posts);
  } catch {
    res.status(500).json({ message: 'Ошибка загрузки статей' });
  }
});

router.post(
  '/blog',
  [
    body('title').trim().notEmpty(),
    body('excerpt').trim().notEmpty(),
    body('content').trim().notEmpty(),
  ],
  validate,
  async (req, res) => {
    try {
      const baseSlug = slugify(req.body.title);
      let slug = baseSlug;
      let counter = 1;
      while (await BlogPost.findOne({ slug })) {
        slug = `${baseSlug}-${counter++}`;
      }
      const post = await BlogPost.create({
        ...req.body,
        slug,
        content: sanitizeHtml(req.body.content),
      });
      res.status(201).json(post);
    } catch {
      res.status(500).json({ message: 'Ошибка создания статьи' });
    }
  }
);

router.put('/blog/:id', async (req, res) => {
  try {
    const post = await BlogPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Статья не найдена' });

    ['title', 'excerpt', 'content', 'image', 'author', 'tags'].forEach((field) => {
      if (req.body[field] !== undefined) {
        post[field] = field === 'content' ? sanitizeHtml(req.body[field]) : req.body[field];
      }
    });

    if (req.body.title && req.body.title !== post.title) {
      const baseSlug = slugify(req.body.title);
      let slug = baseSlug;
      let counter = 1;
      while (await BlogPost.findOne({ slug, _id: { $ne: post._id } })) {
        slug = `${baseSlug}-${counter++}`;
      }
      post.slug = slug;
    }

    await post.save();
    res.json(post);
  } catch {
    res.status(500).json({ message: 'Ошибка обновления статьи' });
  }
});

router.delete('/blog/:id', async (req, res) => {
  try {
    const post = await BlogPost.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ message: 'Статья не найдена' });
    res.json({ message: 'Статья удалена' });
  } catch {
    res.status(500).json({ message: 'Ошибка удаления статьи' });
  }
});

export default router;

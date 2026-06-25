import mongoose from 'mongoose';

const blogPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    excerpt: { type: String, required: true, maxlength: 500 },
    content: { type: String, required: true, maxlength: 20000 },
    image: { type: String, default: '/images/blog-default.jpg' },
    author: { type: String, default: 'Редакция Лесной Поляны' },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

export default mongoose.model('BlogPost', blogPostSchema);

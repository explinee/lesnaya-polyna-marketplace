import mongoose from 'mongoose';

const PLACEHOLDER = '/images/categories/palatki.png';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true, maxlength: 5000 },
    characteristics: [
      {
        key: { type: String, required: true },
        value: { type: String, required: true },
      },
    ],
    price: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      required: true,
      enum: ['palatki', 'mangaly', 'posuda', 'ryukzaki', 'spalniki', 'aksessuary'],
    },
    images: [{ type: String }],
    image: { type: String, default: PLACEHOLDER },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0 },
    stock: { type: Number, default: 0, min: 0 },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.pre('save', function (next) {
  if (this.images?.length) {
    this.image = this.images[0];
  } else if (this.image) {
    this.images = [this.image];
  } else {
    this.images = [PLACEHOLDER];
    this.image = PLACEHOLDER;
  }
  next();
});

productSchema.methods.toJSON = function () {
  const obj = this.toObject();
  if (!obj.images?.length && obj.image) {
    obj.images = [obj.image];
  }
  return obj;
};

productSchema.index({ name: 'text', description: 'text' });

export default mongoose.model('Product', productSchema);

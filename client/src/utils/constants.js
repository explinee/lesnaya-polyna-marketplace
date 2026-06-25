export const CATEGORIES = {
  palatki: { name: 'Палатки', image: '/images/categories/palatki.png', desc: 'Надёжное укрытие для любого путешествия' },
  mangaly: { name: 'Мангалы и грили', image: '/images/categories/mangaly.png', desc: 'Для идеального барбекю на природе' },
  posuda: { name: 'Посуда и термосы', image: '/images/categories/posuda.png', desc: 'Удобная посуда для походов и пикников' },
  ryukzaki: { name: 'Рюкзаки', image: '/images/categories/ryukzaki.png', desc: 'Вместительные и лёгкие модели' },
  spalniki: { name: 'Спальники', image: '/images/categories/spalniki.jpg', desc: 'Тёплый сон под открытым небом' },
  aksessuary: { name: 'Аксессуары', image: '/images/categories/aksessuary.png', desc: 'Всё необходимое для комфорта' },
};

export const DELIVERY_METHODS = {
  courier: { name: 'Курьерская доставка', price: 500, days: '1–3 дня' },
  pickup: { name: 'Самовывоз', price: 0, days: 'Сегодня' },
  post: { name: 'Почта России', price: 350, days: '3–7 дней' },
};

export const PAYMENT_METHODS = {
  cash: {
    name: 'При получении',
    desc: 'Наличными или картой курьеру',
  },
  online: {
    name: 'Онлайн (ЮMoney)',
    desc: 'Карта, ЮMoney, СБП — через ЮKassa',
  },
};

export const getPaymentLabel = (method, isPaid) => {
  if (method === 'online') {
    return isPaid ? 'Оплачено онлайн (ЮMoney)' : 'Онлайн (ЮMoney) — ожидает оплаты';
  }
  return PAYMENT_METHODS.cash.name;
};

export const PAYMENT_ON_DELIVERY = PAYMENT_METHODS.cash.name;

export const ORDER_STATUS = {
  new: 'Новый',
  processing: 'В обработке',
  shipped: 'Отправлен',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
};

export const formatPrice = (price) =>
  new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(price);

export const formatDate = (date) =>
  new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(date));

const FALLBACK_IMAGE = '/images/categories/palatki.png';

export const getProductImages = (product) => {
  if (product?.images?.length) return product.images;
  if (product?.image) return [product.image];
  return [];
};

export const getProductMainImage = (product) => getProductImages(product)[0] || FALLBACK_IMAGE;

export const onImageError = (e) => {
  if (e.target.src.includes('/images/categories/')) {
    e.target.style.opacity = '0.3';
    return;
  }
  e.target.src = FALLBACK_IMAGE;
};

import { Helmet } from 'react-helmet-async';

export default function SEO({ title, description, path = '' }) {
  const siteName = 'Лесная Поляна';
  const fullTitle = title ? `${title} | ${siteName}` : `${siteName} — товары для пикника и туризма`;
  const desc =
    description ||
    'Интернет-магазин товаров для пикника, туризма и активного отдыха. Палатки, мангалы, рюкзаки, спальники и аксессуары с доставкой по России.';

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content="website" />
      <link rel="canonical" href={`https://lesnaya-polyana.ru${path}`} />
    </Helmet>
  );
}

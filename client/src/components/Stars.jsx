export default function Stars({ rating, size = 'md' }) {
  return (
    <div className={`stars stars--${size}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className={star <= Math.round(rating) ? 'stars__filled' : 'stars__empty'}>
          ★
        </span>
      ))}
    </div>
  );
}

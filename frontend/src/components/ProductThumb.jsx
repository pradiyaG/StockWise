import { useState } from 'react';
import { emojiFor, emojiImageUrl } from '../utils/productImage';

// Product picture: uploaded image if there is one, otherwise a picture matched to the product name.
export default function ProductThumb({ product, name, type, size = 44, radius = 12 }) {
  const [failed, setFailed] = useState(false);
  const label = product?.name ?? name ?? '';
  const upload = product?.images?.[0];
  const emoji = emojiFor(label, type);
  const box = {
    width: size, height: size, borderRadius: radius, flexShrink: 0,
    background: 'linear-gradient(135deg, var(--accent-soft), var(--bg-tertiary))',
    display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  };
  if (upload) return <div style={box}><img src={upload} alt={label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>;
  return (
    <div style={box}>
      {failed
        ? <span style={{ fontSize: size * 0.55 }}>{emoji}</span>
        : <img src={emojiImageUrl(emoji)} alt={label} loading="lazy" onError={() => setFailed(true)} style={{ width: '68%', height: '68%' }} />}
    </div>
  );
}

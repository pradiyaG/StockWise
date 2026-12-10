// Maps a product name to an emoji, rendered as a real picture (Twemoji SVG).
// Order matters: more specific words first.
const RULES = [
  // fruits & veg
  ['carrot', '🥕'], ['tomato', '🍅'], ['potato', '🥔'], ['onion', '🧅'], ['garlic', '🧄'], ['broccoli', '🥦'],
  ['cucumber', '🥒'], ['corn', '🌽'], ['pepper', '🌶️'], ['capsicum', '🫑'], ['brinjal', '🍆'], ['eggplant', '🍆'],
  ['spinach', '🥬'], ['lettuce', '🥬'], ['cabbage', '🥬'], ['mushroom', '🍄'], ['pumpkin', '🎃'], ['ginger', '🫚'],
  ['apple', '🍎'], ['banana', '🍌'], ['orange', '🍊'], ['lemon', '🍋'], ['mango', '🥭'], ['grape', '🍇'],
  ['strawberr', '🍓'], ['watermelon', '🍉'], ['pineapple', '🍍'], ['peach', '🍑'], ['cherry', '🍒'],
  ['pear', '🍐'], ['kiwi', '🥝'], ['coconut', '🥥'], ['avocado', '🥑'], ['blueberr', '🫐'], ['berry', '🍓'],
  // dairy / staples / drinks
  ['egg', '🥚'], ['milk', '🥛'], ['cheese', '🧀'], ['butter', '🧈'], ['yogurt', '🥛'], ['curd', '🥛'], ['paneer', '🧀'],
  ['rice', '🍚'], ['wheat', '🌾'], ['flour', '🌾'], ['atta', '🌾'], ['maida', '🌾'], ['dal', '🫘'], ['lentil', '🫘'], ['bean', '🫘'],
  ['bread', '🍞'], ['bun', '🍞'], ['toast', '🍞'], ['croissant', '🥐'], ['baguette', '🥖'], ['bagel', '🥯'], ['pretzel', '🥨'],
  ['pancake', '🥞'], ['waffle', '🧇'], ['cupcake', '🧁'], ['muffin', '🧁'], ['cake', '🍰'], ['pastry', '🥧'], ['pie', '🥧'],
  ['donut', '🍩'], ['doughnut', '🍩'], ['danut', '🍩'], ['cookie', '🍪'], ['biscuit', '🍪'], ['chocolate', '🍫'], ['candy', '🍬'],
  ['chips', '🍟'], ['fries', '🍟'], ['popcorn', '🍿'], ['honey', '🍯'], ['salt', '🧂'], ['sugar', '🍬'], ['oil', '🫒'], ['olive', '🫒'],
  ['water', '💧'], ['juice', '🧃'], ['soda', '🥤'], ['cola', '🥤'], ['coffee', '☕'], ['espresso', '☕'], ['cappuccino', '☕'],
  ['latte', '☕'], ['tea', '🍵'], ['beer', '🍺'], ['wine', '🍷'],
  // meat / kitchen
  ['chicken', '🍗'], ['meat', '🥩'], ['mutton', '🥩'], ['beef', '🥩'], ['bacon', '🥓'], ['fish', '🐟'], ['shrimp', '🦐'], ['prawn', '🦐'],
  ['pizza', '🍕'], ['burger', '🍔'], ['sandwich', '🥪'], ['noodle', '🍜'], ['pasta', '🍝'], ['soup', '🍲'], ['salad', '🥗'],
  // pharmacy
  ['syrup', '🧴'], ['tablet', '💊'], ['capsule', '💊'], ['paracetamol', '💊'], ['amoxicillin', '💊'], ['antibiotic', '💊'],
  ['vitamin', '💊'], ['medicine', '💊'], ['pill', '💊'], ['bandage', '🩹'], ['plaster', '🩹'], ['first aid', '🩹'],
  ['syringe', '💉'], ['injection', '💉'], ['thermometer', '🌡️'], ['mask', '😷'], ['sanitizer', '🧴'], ['cream', '🧴'], ['lotion', '🧴'],
  // electronics
  ['laptop', '💻'], ['computer', '🖥️'], ['monitor', '🖥️'], ['phone', '📱'], ['mobile', '📱'], ['tablet pc', '📱'], ['ipad', '📱'],
  ['headphone', '🎧'], ['earphone', '🎧'], ['earbud', '🎧'], ['speaker', '🔊'], ['camera', '📷'], ['tv', '📺'], ['television', '📺'],
  ['watch', '⌚'], ['keyboard', '⌨️'], ['mouse', '🖱️'], ['printer', '🖨️'], ['charger', '🔌'], ['cable', '🔌'], ['battery', '🔋'],
  ['bulb', '💡'], ['lamp', '💡'], ['fan', '🌀'], ['console', '🎮'], ['game', '🎮'], ['router', '📡'],
  // clothing
  ['shirt', '👕'], ['t-shirt', '👕'], ['tshirt', '👕'], ['jeans', '👖'], ['pant', '👖'], ['trouser', '👖'], ['dress', '👗'], ['skirt', '👗'],
  ['saree', '🥻'], ['jacket', '🧥'], ['coat', '🧥'], ['sweater', '🧶'], ['sock', '🧦'], ['shoe', '👟'], ['sneaker', '👟'], ['sandal', '👡'],
  ['boot', '🥾'], ['heel', '👠'], ['hat', '👒'], ['cap', '🧢'], ['bag', '👜'], ['scarf', '🧣'], ['glove', '🧤'], ['tie', '👔'], ['bikini', '👙'],
  // hardware
  ['hammer', '🔨'], ['wrench', '🔧'], ['spanner', '🔧'], ['screwdriver', '🪛'], ['screw', '🔩'], ['bolt', '🔩'], ['nut', '🔩'], ['nail', '📌'],
  ['drill', '🪚'], ['saw', '🪚'], ['paint', '🎨'], ['brush', '🖌️'], ['ladder', '🪜'], ['pipe', '🚰'], ['tap', '🚰'], ['plug', '🔌'],
  ['wire', '🔌'], ['tape', '📏'], ['rope', '🪢'], ['lock', '🔒'], ['key', '🔑'], ['toolbox', '🧰'], ['tool', '🛠️'],
  // stationery
  ['pen', '🖊️'], ['pencil', '✏️'], ['marker', '🖍️'], ['crayon', '🖍️'], ['notebook', '📓'], ['diary', '📔'], ['book', '📚'], ['paper', '📄'],
  ['envelope', '✉️'], ['scissor', '✂️'], ['ruler', '📏'], ['stapler', '📎'], ['clip', '📎'], ['glue', '🧴'], ['calculator', '🧮'],
  ['folder', '📁'], ['file', '📁'], ['eraser', '🧽'], ['sticky', '📝'],
  // household
  ['soap', '🧼'], ['detergent', '🧴'], ['shampoo', '🧴'], ['toothpaste', '🪥'], ['toothbrush', '🪥'], ['tissue', '🧻'], ['toilet', '🧻'],
  ['broom', '🧹'], ['bucket', '🪣'], ['sponge', '🧽'], ['candle', '🕯️'], ['towel', '🧺'],
];

const DEFAULT_BY_TYPE = {
  grocery: '🛒', bakery: '🥐', electronics: '🔌', pharmacy: '💊', clothing: '👕',
  hardware: '🛠️', stationery: '✏️', restaurant: '🍽️', other: '📦',
};

export function emojiFor(name = '', type = 'other') {
  const n = name.toLowerCase();
  for (const [k, e] of RULES) if (n.includes(k)) return e;
  return DEFAULT_BY_TYPE[type] || '📦';
}

const codepoints = (emoji) =>
  Array.from(emoji).map((c) => c.codePointAt(0).toString(16)).filter((c) => c !== 'fe0f').join('-');

export const emojiImageUrl = (emoji) =>
  `https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.0/assets/svg/${codepoints(emoji)}.svg`;

// Resize an uploaded image to a small data-URL so it can be stored on the product.
export function fileToThumb(file, size = 160) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const r = Math.min(1, size / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

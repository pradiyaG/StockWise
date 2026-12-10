import grocery from '../assets/categories/grocery.png';
import bakery from '../assets/categories/bakery.png';
import electronics from '../assets/categories/electronics.png';
import pharmacy from '../assets/categories/pharmacy.png';
import clothing from '../assets/categories/clothing.png';
import hardware from '../assets/categories/hardware.png';
import stationery from '../assets/categories/stationery.png';
import restaurant from '../assets/categories/restaurant.png';
import other from '../assets/categories/other.png';

export const CATEGORY_ART = { grocery, bakery, electronics, pharmacy, clothing, hardware, stationery, restaurant, other };
export const getArt = (type) => CATEGORY_ART[type] || other;

import { createContext, useContext, useState, useEffect } from 'react';

const StoreContext = createContext(null);

export const StoreProvider = ({ children }) => {
  const [store, setStore] = useState(() => {
    try { return JSON.parse(localStorage.getItem('stockwise_store_info')); } catch { return null; }
  });

  const selectStore = (s) => {
    localStorage.setItem('stockwise_store', s._id);
    localStorage.setItem('stockwise_store_info', JSON.stringify({ _id: s._id, name: s.name, type: s.type }));
    setStore({ _id: s._id, name: s.name, type: s.type });
  };
  const clearStore = () => {
    localStorage.removeItem('stockwise_store');
    localStorage.removeItem('stockwise_store_info');
    setStore(null);
  };

  useEffect(() => {
    const el = document.documentElement;
    if (store?.type) el.setAttribute('data-store', store.type);
  }, [store?.type]);

  return <StoreContext.Provider value={{ store, selectStore, clearStore }}>{children}</StoreContext.Provider>;
};

export const useStore = () => useContext(StoreContext);

// Shared per-category presentation + behaviour
import {
  ShoppingBasket, Cake, Smartphone, Pill, Shirt, Wrench, PenTool, UtensilsCrossed, Store as StoreIcon,
} from 'lucide-react';

export const STORE_ICONS = {
  grocery: ShoppingBasket, bakery: Cake, electronics: Smartphone, pharmacy: Pill,
  clothing: Shirt, hardware: Wrench, stationery: PenTool, restaurant: UtensilsCrossed, other: StoreIcon,
};
export const PERISHABLE = ['grocery', 'bakery', 'pharmacy', 'restaurant'];
export const UNITS = {
  grocery: ['kg', 'g', 'ltr', 'pcs', 'pack'], bakery: ['pcs', 'kg', 'box', 'dozen'],
  electronics: ['pcs', 'box', 'set'], pharmacy: ['strip', 'bottle', 'box', 'pcs'],
  clothing: ['pcs', 'set', 'pair'], hardware: ['pcs', 'kg', 'box', 'm'],
  stationery: ['pcs', 'pack', 'box', 'ream'], restaurant: ['kg', 'ltr', 'pcs', 'pack'], other: ['pcs', 'kg', 'box'],
};

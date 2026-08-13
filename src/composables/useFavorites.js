import { reactive } from "vue";

const favorites = reactive(new Set());
let storageKey = "";

export function useFavorites() {
  const init = (name) => {
    storageKey = `Favourites:${name}`;
    favorites.clear();
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || "[]");
      data.forEach((k) => favorites.add(k));
    } catch {
      // ignore
    }
  };

  const toggle = (key) => {
    if (favorites.has(key)) favorites.delete(key);
    else favorites.add(key);
    if (storageKey)
      localStorage.setItem(storageKey, JSON.stringify([...favorites]));
  };

  const isFavorite = (key) => favorites.has(key);

  return { favorites, init, toggle, isFavorite };
}

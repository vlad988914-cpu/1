export const RENTAL_AREAS = [
  { slug: "mykolaivska", name: "Миколаївська область", loc: "у Миколаївській області", cities: ["Миколаїв", "Вознесенськ", "Первомайськ", "Південноукраїнськ", "Очаків"] },
  { slug: "odeska", name: "Одеська область", loc: "в Одеській області", cities: ["Одеса"] },
  { slug: "dnipropetrovska", name: "Дніпропетровська область", loc: "у Дніпропетровській області", cities: ["Дніпро"] },
  { slug: "kyivska", name: "Київська область", loc: "у Київській області", cities: ["Київ"] },
  { slug: "lvivska", name: "Львівська область", loc: "у Львівській області", cities: ["Львів"] },
];

export function matchesRequestRegion(requestRegion, listingRegion) {
  if (requestRegion === listingRegion) return true;
  const area = RENTAL_AREAS.find((entry) => entry.name === requestRegion);
  return area?.cities.includes(listingRegion) ?? false;
}

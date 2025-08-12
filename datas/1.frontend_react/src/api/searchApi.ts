import { SearchResult } from '../types';

const mockSearchResults: SearchResult[] = [
  { id: '1', name: 'Stylish Denim Jacket', category: 'Apparel', price: 79.99, imageUrl: '/images/denim_jacket.jpg' },
  { id: '2', name: 'Classic Leather Boots', category: 'Footwear', price: 120.00, imageUrl: '/images/leather_boots.jpg' },
  { id: '3', name: 'Vintage Graphic Tee', category: 'Apparel', price: 29.50, imageUrl: '/images/graphic_tee.jpg' },
  { id: '4', name: 'Minimalist Backpack', category: 'Accessories', price: 55.00, imageUrl: '/images/backpack.jpg' },
  { id: '5', name: 'Cozy Knit Sweater', category: 'Apparel', price: 65.00, imageUrl: '/images/knit_sweater.jpg' },
  { id: '6', name: 'Sporty Sneakers', category: 'Footwear', price: 85.00, imageUrl: '/images/sneakers.jpg' },
  { id: '7', name: 'Elegant Silk Scarf', category: 'Accessories', price: 35.00, imageUrl: '/images/silk_scarf.jpg' },
  { id: '8', name: 'Slim Fit Chinos', category: 'Apparel', price: 49.99, imageUrl: '/images/chinos.jpg' },
  { id: '9', name: 'Waterproof Raincoat', category: 'Apparel', price: 95.00, imageUrl: '/images/raincoat.jpg' },
  { id: '10', name: 'Bohemian Maxi Dress', category: 'Apparel', price: 70.00, imageUrl: '/images/maxi_dress.jpg' },
];

export const fetchSearchResults = (query: string): Promise<SearchResult[]> => {
  return new Promise((resolve) => {
    // Simulate network delay
    setTimeout(() => {
      const lowerCaseQuery = query.toLowerCase();
      const filteredResults = mockSearchResults.filter(item => 
        item.name.toLowerCase().includes(lowerCaseQuery) || 
        item.category.toLowerCase().includes(lowerCaseQuery)
      );
      resolve(filteredResults);
    }, 500); // 의도적인 지연 500ms
  });
};

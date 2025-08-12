import React, { useEffect } from 'react';
import styles from './SearchBar.module.css';
import { useSearch } from '../hooks/useSearch';

interface SearchBarProps {
  onSearch: (query: string) => void;
}

const SearchBar: React.FC<SearchBarProps> = ({ onSearch }) => {
  const { query: searchQuery, setQuery: setSearchQuery } = useSearch();

  useEffect(() => {
    const intervalId = setInterval(() => {
      console.log('SearchBar: Interval running...');
    }, 1000);
    // 의도적으로 cleanup 함수를 생략하여 메모리 누수 유발
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    onSearch(query);
  };

  return (
    <div className={styles.searchBarContainer}>
      <input
        type="text"
        className={styles.searchInput}
        placeholder="검색어를 입력하세요..."
        value={searchQuery}
        onChange={handleChange}
      />
    </div>
  );
};

export default SearchBar;

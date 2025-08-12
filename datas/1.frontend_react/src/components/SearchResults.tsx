import React from 'react';
import styles from './SearchResults.module.css';
import { Product } from '../types';

interface SearchResultsProps {
  results: Product[];
  loading: boolean;
  error: string | null;
}

const SearchResults: React.FC<SearchResultsProps> = ({ results, loading, error }) => {
  if (loading) {
    return <div className={styles.message}>검색 중...</div>;
  }

  if (error) {
    return <div className={styles.message} style={{ color: 'red' }}>에러: {error}</div>;
  }

  if (results.length === 0) {
    return <div className={styles.message}>검색 결과가 없습니다.</div>;
  }

  // 이 컴포넌트는 props가 변경되지 않아도 불필요하게 리렌더링될 수 있도록 의도적으로 설계되었습니다.
  // React.memo를 사용하지 않아 부모 컴포넌트의 상태 변경 시 항상 리렌더링됩니다.
  console.log('SearchResults rendered', results);

  return (
    <div className={styles.searchResultsContainer}>
      <ul className={styles.resultsList}>
        {results.map((product) => (
          <li key={product.id} className={styles.resultItem}>
            <img src={product.imageUrl} alt={product.name} className={styles.productImage} />
            <div className={styles.productInfo}>
              <h3 className={styles.productName}>{product.name}</h3>
              <p className={styles.productPrice}>{product.price.toLocaleString()}원</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default SearchResults;

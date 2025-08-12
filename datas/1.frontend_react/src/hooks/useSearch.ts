
// src/hooks/useSearch.ts
import { useState, useEffect } from 'react';
import { fetchSearchResults } from '../api/searchApi';
import { SearchResult } from '../types';

export const useSearch = (initialQuery: string = '') => {
  const [query, setQuery] = useState<string>(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (query.length === 0) {
      setResults([]);
      return;
    }

    setLoading(true);
    setError(null);

    const fetchResults = async () => {
      try {
        const data = await fetchSearchResults(query);
        setResults(data);
      } catch (err) {
        setError('Failed to fetch search results.');
        setResults([]);
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, [query]);

  return { query, setQuery, results, loading, error };
};


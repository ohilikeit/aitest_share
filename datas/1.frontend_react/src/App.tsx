import React from 'react';
import SearchBar from './components/SearchBar';
import SearchResults from './components/SearchResults';
import { SearchResult } from './types';

function App() {
  const [results, setResults] = React.useState<SearchResult[]>([]);

  return (
    <div className="App">
      <h1>스타일하이브 검색</h1>
      <SearchBar onSearch={setResults} />
      <SearchResults results={results} />
    </div>
  );
}

export default App;

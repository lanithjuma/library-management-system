import { useEffect, useState } from 'react';

const DELAY_MS = 400;

export default function SearchBar({ onSearch }) {
  const [value, setValue] = useState('');

  // Wait until the user stops typing, then notify the parent.
  // The cleanup cancels the pending timer on every keystroke (and on unmount).
  useEffect(() => {
    const timer = setTimeout(() => onSearch(value.trim()), DELAY_MS);
    return () => clearTimeout(timer);
  }, [value, onSearch]);

  return (
    <label className="field grow">
      <span>Search</span>
      <input
        type="search"
        placeholder="Title or author…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </label>
  );
}

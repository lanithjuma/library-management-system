import {
  createContext, useCallback, useContext, useEffect, useMemo, useReducer,
} from 'react';
import { useAuth } from './AuthContext.jsx';

const ReadingListContext = createContext(null);

// ---- reducer: the three actions ----
function reducer(state, action) {
  switch (action.type) {
    case 'add':
      return state.some((b) => b.id === action.book.id) ? state : [...state, action.book];
    case 'remove':
      return state.filter((b) => b.id !== action.id);
    case 'clear':
      return [];
    default:
      return state;
  }
}

function load(storageKey) {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Keep only what the list needs, so stale full records aren't stored.
const toItem = (book) => ({
  id: book.id,
  title: book.title,
  author: book.author,
  genre: book.genre?.name ?? null,
});

function ListState({ storageKey, children }) {
  const [items, dispatch] = useReducer(reducer, storageKey, load);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items, storageKey]);

  const addBook = useCallback((book) => dispatch({ type: 'add', book: toItem(book) }), []);
  const removeBook = useCallback((id) => dispatch({ type: 'remove', id }), []);
  const clearList = useCallback(() => dispatch({ type: 'clear' }), []);

  const value = useMemo(
    () => ({
      items,
      count: items.length,
      addBook,
      removeBook,
      clearList,
      isInList: (id) => items.some((b) => b.id === id),
    }),
    [items, addBook, removeBook, clearList],
  );

  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>;
}

// Each user gets their own saved list. Changing the key remounts ListState,
// which reloads the right list (and a logged-out visitor gets an empty one).
export function ReadingListProvider({ children }) {
  const { user } = useAuth();
  const storageKey = user ? `library_reading_list_${user.id}` : 'library_reading_list_guest';
  return (
    <ListState key={storageKey} storageKey={storageKey}>
      {children}
    </ListState>
  );
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) throw new Error('useReadingList must be used inside <ReadingListProvider>');
  return ctx;
}

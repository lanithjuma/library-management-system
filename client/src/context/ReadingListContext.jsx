import {
  createContext, useCallback, useContext, useEffect, useMemo, useReducer,
} from 'react';
import { useAuth } from './AuthContext.jsx';

const ReadingListContext = createContext(null);

const GUEST_KEY = 'library_reading_list_guest';
const userKey = (id) => `library_reading_list_${id}`;

export const ADD_BOOK = 'ADD_BOOK';
export const REMOVE_BOOK = 'REMOVE_BOOK';
export const CLEAR_LIST = 'CLEAR_LIST';

export function readingListReducer(state, action) {
  switch (action.type) {
    case ADD_BOOK:
      return state.some((b) => b.id === action.payload.id) ? state : [...state, action.payload];
    case REMOVE_BOOK:
      return state.filter((b) => b.id !== action.payload);
    case CLEAR_LIST:
      return [];
    default:
      return state;
  }
}

function load(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Restore the saved list. When a user has just logged in, mergeFrom is the guest
// key: the guest's books are added to the account's list (duplicates skipped).
function init({ storageKey, mergeFrom }) {
  const own = load(storageKey);
  if (!mergeFrom) return own;
  const extra = load(mergeFrom).filter((g) => !own.some((o) => o.id === g.id));
  return [...own, ...extra];
}

// Keep only what the list needs, so stale full records aren't stored.
const toItem = (book) => ({
  id: book.id,
  title: book.title,
  author: book.author,
  genre: book.genre?.name ?? null,
});

function ListState({ storageKey, mergeFrom, children }) {
  const [items, dispatch] = useReducer(readingListReducer, { storageKey, mergeFrom }, init);

  // Persist on every change.
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items, storageKey]);

  // Once merged into the account list, empty the guest list so it isn't merged twice.
  useEffect(() => {
    if (!mergeFrom) return;
    try {
      localStorage.removeItem(mergeFrom);
    } catch {
      /* ignore */
    }
  }, [mergeFrom]);

  const addBook = useCallback((book) => dispatch({ type: ADD_BOOK, payload: toItem(book) }), []);
  const removeBook = useCallback((id) => dispatch({ type: REMOVE_BOOK, payload: id }), []);
  const clearList = useCallback(() => dispatch({ type: CLEAR_LIST }), []);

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

// Guests and each account get their own saved list. Changing the key remounts
// ListState, which reloads the right list (merging the guest list on login).
export function ReadingListProvider({ children }) {
  const { user } = useAuth();
  const storageKey = user ? userKey(user.id) : GUEST_KEY;
  return (
    <ListState key={storageKey} storageKey={storageKey} mergeFrom={user ? GUEST_KEY : null}>
      {children}
    </ListState>
  );
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) throw new Error('useReadingList must be used inside <ReadingListProvider>');
  return ctx;
}

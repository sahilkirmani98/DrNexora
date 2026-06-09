import { useState, useEffect } from "react";
import { SEARCH_DEBOUNCE_MS } from "../constants";

export function useSearchDebounce(value: string, delay = SEARCH_DEBOUNCE_MS): string {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

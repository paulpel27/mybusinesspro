import { useCallback, useState } from "react";

// Row selection for list screens: keeps the selected ids and the helpers the
// lists need for their bulk actions.
export default function useSelection() {
  const [selected, setSelected] = useState([]);

  const isSelected = useCallback((id) => selected.includes(id), [selected]);
  const toggle = useCallback(
    (id) => setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id])),
    []
  );
  const clear = useCallback(() => setSelected([]), []);
  const selectAll = useCallback((ids) => setSelected(ids), []);

  return { selected, isSelected, toggle, clear, selectAll };
}
import { useSearchParams } from "react-router-dom";
import { currentMonth, validMonth } from "../utils.js";

// The selected month lives in the URL (?month=2026-10), so it survives a refresh, works with the
// Back button, and the nav links can carry it from page to page.
export default function useMonthParam() {
  const [params, setParams] = useSearchParams();
  const month = validMonth(params.get("month"));

  function setMonth(next) {
    setParams((prev) => {
      const updated = new URLSearchParams(prev);
      if (next === currentMonth()) updated.delete("month");
      else updated.set("month", next);
      return updated;
    });
  }

  return [month, setMonth];
}

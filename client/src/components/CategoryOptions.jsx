// <option>s for a category <select>. Once the user has custom categories, the list is split
// into "Built-in" and "Your categories" groups.
export default function CategoryOptions({ categories }) {
  const builtIn = categories.filter((c) => !c.is_custom);
  const custom = categories.filter((c) => c.is_custom);
  const options = (list) => list.map((c) => <option key={c.category_id} value={c.category_id}>{c.name}</option>);

  if (custom.length === 0) return options(builtIn);
  return (
    <>
      <optgroup label="Built-in">{options(builtIn)}</optgroup>
      <optgroup label="Your categories">{options(custom)}</optgroup>
    </>
  );
}

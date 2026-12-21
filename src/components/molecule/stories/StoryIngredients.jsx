import ProductPicker from "../ingredients/ProductPicker";
import { naira } from "../ingredients/format";

const MIN_QTY = 1;
const MAX_QTY = 99; // same limits as the IngredientList schema on the API

const clampQty = (value) => {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return MIN_QTY;
  return Math.min(MAX_QTY, Math.max(MIN_QTY, n));
};

/**
 * Ingredient rows for a story.
 *
 * rows:     [{ product_id, quantity, name, price }]
 * onChange: called with the full, updated rows array
 * loading:  true while the attached list is still being fetched
 * attachedListName: name of the saved list these rows came from (if any)
 */
export default function StoryIngredients({
  rows = [],
  loading = false,
  attachedListName = "",
  onChange,
}) {
  const addProduct = (id, product) => {
    if (!id || !product) return;
    if (rows.some((row) => String(row.product_id) === String(id))) return;
    onChange([
      ...rows,
      {
        product_id: String(id),
        quantity: 1,
        name: product.product_name,
        price: product.product_price,
      },
    ]);
  };

  const setQuantity = (productId, quantity) =>
    onChange(
      rows.map((row) =>
        row.product_id === productId ? { ...row, quantity } : row,
      ),
    );

  const removeRow = (productId) =>
    onChange(rows.filter((row) => row.product_id !== productId));

  const total = rows.reduce(
    (sum, row) => sum + (Number(row.price) || 0) * (Number(row.quantity) || 0),
    0,
  );

  return (
    <div className="rounded-lg border border-dashed p-4">
      <div className="mb-3">
        <h3 className="text-sm font-medium">Ingredients</h3>
        <p className="text-xs text-gray-500">
          Products readers can add to their cart from this story.
          {attachedListName ? ` Saved as “${attachedListName}”.` : ""}
        </p>
      </div>

      {loading ? (
        <p className="py-3 text-sm text-gray-500">Loading ingredients…</p>
      ) : rows.length === 0 ? (
        <p className="py-3 text-sm text-gray-500">
          No ingredients yet. Search for a product below to add one.
        </p>
      ) : (
        <ul className="mb-3 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          {rows.map((row) => (
            <li
              key={row.product_id}
              className="flex items-center gap-3 px-3 py-2 text-sm"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-gray-900">{row.name}</span>
                {row.price != null && (
                  <span className="block text-xs text-gray-500">
                    {naira(row.price)} each
                  </span>
                )}
              </span>
              <label className="flex items-center gap-1 text-xs text-gray-500">
                Qty
                <input
                  type="number"
                  inputMode="numeric"
                  min={MIN_QTY}
                  max={MAX_QTY}
                  value={row.quantity}
                  onChange={(e) =>
                    setQuantity(row.product_id, clampQty(e.target.value))
                  }
                  className="w-16 rounded-md border border-gray-300 p-1 text-center text-sm text-gray-900 outline-none focus:border-mainGreen"
                />
              </label>
              <button
                type="button"
                onClick={() => removeRow(row.product_id)}
                aria-label={`Remove ${row.name}`}
                className="text-xs text-red-600 hover:underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <ProductPicker
        value=""
        onChange={addProduct}
        excludeIds={rows.map((row) => row.product_id)}
        disabled={loading}
      />

      {rows.length > 0 && (
        <p className="mt-3 text-right text-xs text-gray-500">
          {rows.length} {rows.length === 1 ? "item" : "items"} · about{" "}
          <span className="font-medium text-gray-800">{naira(total)}</span>
        </p>
      )}
    </div>
  );
}

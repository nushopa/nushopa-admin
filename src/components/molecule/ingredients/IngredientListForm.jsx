import { useState } from "react";
import { toast } from "react-toastify";
import {
  useCreateIngredientListMutation,
  useUpdateIngredientListMutation,
  useGetProductsQuery,
} from "../../../services/api";
import ProductPicker from "./ProductPicker";
import { MAX_QTY } from "./format";

/**
 * Modal to create a list (with its first items) or edit an existing list's
 * details. Items of an existing list are managed on the detail page.
 */
export default function IngredientListForm({ list = null, onClose, onSaved }) {
  const editing = Boolean(list);
  const [createList, { isLoading: creating }] =
    useCreateIngredientListMutation();
  const [updateList, { isLoading: updating }] =
    useUpdateIngredientListMutation();
  const saving = creating || updating;

  const [name, setName] = useState(list?.name ?? "");
  const [description, setDescription] = useState(list?.description ?? "");
  const [isActive, setIsActive] = useState(list?.is_active ?? true);
  const [items, setItems] = useState([]); // [{ product_id, quantity }]
  const [pickProduct, setPickProduct] = useState("");
  const [pickQty, setPickQty] = useState(1);

  const addRow = () => {
    if (!pickProduct) return;
    const qty = Number(pickQty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      toast.error(`Quantity must be a whole number from 1 to ${MAX_QTY}.`);
      return;
    }
    setItems((rows) => [...rows, { product_id: pickProduct, quantity: qty }]);
    setPickProduct("");
    setPickQty(1);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!name.trim()) {
      toast.error("Give the list a name.");
      return;
    }
    if (!editing && items.length === 0) {
      toast.error("Add at least one product from the store.");
      return;
    }
    try {
      const body = {
        name: name.trim(),
        description: description.trim(),
        is_active: isActive,
      };
      const res = editing
        ? await updateList({ id: list._id, ...body }).unwrap()
        : await createList({ ...body, items }).unwrap();
      toast.success(res?.message || "Saved.");
      onSaved?.(res?.list);
      onClose();
    } catch (err) {
      toast.error(err?.data?.message || "Could not save the list.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? "Edit ingredient list" : "Create ingredient list"}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 className="mb-4 text-xl font-semibold text-gray-800">
          {editing ? "Edit list details" : "Create ingredient list"}
        </h2>

        <label htmlFor="il-name" className="text-sm font-medium text-gray-700">
          List name
        </label>
        <input
          id="il-name"
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Jollof rice for 4"
          className="mb-4 mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm outline-none focus:border-mainGreen"
        />

        <label htmlFor="il-desc" className="text-sm font-medium text-gray-700">
          Description (optional)
        </label>
        <textarea
          id="il-desc"
          value={description}
          maxLength={500}
          rows={3}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this list for? Customers see this."
          className="mb-4 mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm outline-none focus:border-mainGreen"
        />

        <label className="mb-4 flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          Active (customers can see and use this list)
        </label>

        {!editing && (
          <div className="mb-4 rounded-lg border border-gray-200 p-3">
            <p className="mb-2 text-sm font-medium text-gray-700">
              Items ({items.length})
            </p>
            <p className="mb-2 text-xs text-gray-500">
              Pick from the products already in your store. At least one is
              needed.
            </p>
            {items.length > 0 && (
              <ul className="mb-3 space-y-1">
                {items.map((row, i) => (
                  <ProductRow
                    key={row.product_id}
                    row={row}
                    onRemove={() =>
                      setItems((rows) => rows.filter((_, idx) => idx !== i))
                    }
                  />
                ))}
              </ul>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex-1">
                <ProductPicker
                  value={pickProduct}
                  onChange={setPickProduct}
                  excludeIds={items.map((i) => i.product_id)}
                />
              </div>
              <input
                type="number"
                min={1}
                max={MAX_QTY}
                value={pickQty}
                aria-label="Quantity"
                onChange={(e) => setPickQty(e.target.value)}
                className="w-20 rounded-lg border border-gray-300 p-2 text-sm"
              />
              <button
                type="button"
                onClick={addRow}
                disabled={!pickProduct}
                className="rounded-lg bg-mainGreen px-3 py-2 text-sm text-white disabled:opacity-40"
              >
                Add
              </button>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              You can add more or change quantities later from the list&apos;s
              page.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || (!editing && items.length === 0)}
            className="rounded-lg bg-mainGreen px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : editing ? "Save changes" : "Create list"}
          </button>
        </div>
      </form>
    </div>
  );
}

// Shows the product's name by looking it up in the same cached product list.
function ProductRow({ row, onRemove }) {
  const { data } = useGetProductsQuery({ page: 1, limit: 1000 });
  const product = (data?.products ?? []).find((p) => p._id === row.product_id);
  return (
    <li className="flex items-center justify-between rounded bg-gray-50 px-2 py-1 text-sm">
      <span>
        {product?.product_name ?? "Product"} × {row.quantity}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove item"
        className="text-red-600 hover:underline"
      >
        Remove
      </button>
    </li>
  );
}

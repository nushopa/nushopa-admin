import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { TrashIcon } from "@heroicons/react/24/outline";
import DefaultLayout from "../layouts/defaultLayout";
import {
  useGetIngredientListQuery,
  useUpdateIngredientListMutation,
  useDeleteIngredientListMutation,
  useAddIngredientItemMutation,
  useUpdateIngredientItemMutation,
  useRemoveIngredientItemMutation,
} from "../services/api";
import IngredientListForm from "../components/molecule/ingredients/IngredientListForm";
import ProductPicker from "../components/molecule/ingredients/ProductPicker";
import { naira, MAX_QTY } from "../components/molecule/ingredients/format";

const errorMessage = (err, fallback) => err?.data?.message || fallback;

function QuantityEditor({ value, onSave, disabled }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  const commit = () => {
    const qty = Number(draft);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      toast.error(`Quantity must be a whole number from 1 to ${MAX_QTY}.`);
      setDraft(String(value));
      return;
    }
    if (qty !== value) onSave(qty);
  };

  return (
    <input
      type="number"
      min={1}
      max={MAX_QTY}
      value={draft}
      disabled={disabled}
      aria-label="Quantity"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="w-20 rounded-lg border border-gray-300 p-1.5 text-sm"
    />
  );
}

const stockBadge = (product) => {
  if (!product) return ["Product removed", "bg-red-100 text-red-800"];
  if (product.is_disabled)
    return ["Ordering disabled", "bg-amber-100 text-amber-800"];
  if (product.out_of_stock || product.product_total <= 0)
    return ["Out of stock", "bg-red-100 text-red-800"];
  return ["In stock", "bg-green-100 text-green-800"];
};

export default function IngredientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useGetIngredientListQuery(id);
  const [updateList] = useUpdateIngredientListMutation();
  const [deleteList] = useDeleteIngredientListMutation();
  const [addItem, { isLoading: adding }] = useAddIngredientItemMutation();
  const [updateItem, { isLoading: savingQty }] =
    useUpdateIngredientItemMutation();
  const [removeItem] = useRemoveIngredientItemMutation();

  const [editing, setEditing] = useState(false);
  const [pickProduct, setPickProduct] = useState("");
  const [pickQty, setPickQty] = useState(1);

  const list = data?.list;

  const run = async (promise, fallback) => {
    try {
      const res = await promise.unwrap();
      toast.success(res?.message || "Done.");
      return res;
    } catch (err) {
      toast.error(errorMessage(err, fallback));
      return null;
    }
  };

  const handleAdd = async () => {
    const qty = Number(pickQty);
    if (!pickProduct) return;
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      toast.error(`Quantity must be a whole number from 1 to ${MAX_QTY}.`);
      return;
    }
    const res = await run(
      addItem({ id, product_id: pickProduct, quantity: qty }),
      "Could not add the item.",
    );
    if (res) {
      setPickProduct("");
      setPickQty(1);
    }
  };

  const handleRemove = (item) => {
    const name = item.product?.product_name ?? "this item";
    if (!window.confirm(`Remove ${name} from the list?`)) return;
    run(
      removeItem({ id, productId: item.product_id }),
      "Could not remove the item.",
    );
  };

  const handleDeleteList = async () => {
    if (
      !window.confirm(
        `Delete the whole list "${list.name}"? This cannot be undone.`,
      )
    )
      return;
    const res = await run(deleteList(id), "Could not delete the list.");
    if (res) navigate("/ingredients", { replace: true });
  };

  const toggleActive = () =>
    run(
      updateList({ id, is_active: !list.is_active }),
      "Could not update the list.",
    );

  return (
    <DefaultLayout>
      <div className="mx-auto w-[96%] py-6">
        <button
          type="button"
          onClick={() => navigate("/ingredients")}
          className="mb-4 text-sm text-mainGreen hover:underline"
        >
          ← All ingredient lists
        </button>

        {isLoading ? (
          <p className="py-16 text-center text-gray-500">Loading…</p>
        ) : isError || !list ? (
          <div className="py-16 text-center">
            <p className="mb-3 text-gray-600">
              This list couldn&apos;t be loaded. It may have been deleted.
            </p>
            <button
              type="button"
              onClick={refetch}
              className="rounded-lg border px-4 py-2 text-sm"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3">
                  <h1 className="font-workSans text-2xl font-semibold text-gray-800">
                    {list.name}
                  </h1>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      list.is_active
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {list.is_active ? "Active" : "Draft"}
                  </span>
                </div>
                {list.description && (
                  <p className="mt-1 text-gray-600">{list.description}</p>
                )}
                <p className="mt-2 text-sm text-gray-500">
                  {list.item_count} item{list.item_count === 1 ? "" : "s"} ·
                  Estimated total <strong>{naira(list.estimated_total)}</strong>{" "}
                  · Created {new Date(list.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  Edit details
                </button>
                <button
                  type="button"
                  onClick={toggleActive}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {list.is_active ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteList}
                  className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white"
                >
                  Delete list
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl bg-white shadow">
              <table className="w-full min-w-max table-auto text-left">
                <thead>
                  <tr className="bg-blue-gray-50/50 text-sm text-gray-600">
                    {[
                      "Product",
                      "Unit price",
                      "Quantity",
                      "Line total",
                      "Stock",
                      "",
                    ].map((h) => (
                      <th
                        key={h}
                        className="border-y border-blue-gray-100 p-4 font-normal"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {list.items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center text-gray-500"
                      >
                        No items yet. Add a product below.
                      </td>
                    </tr>
                  ) : (
                    list.items.map((item) => {
                      const [label, tone] = stockBadge(item.product);
                      return (
                        <tr
                          key={String(item.product_id)}
                          className="border-b border-blue-gray-50"
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              {item.product?.product_image && (
                                <img
                                  src={item.product.product_image}
                                  alt=""
                                  className="h-10 w-10 rounded object-cover"
                                />
                              )}
                              <span className="font-medium text-gray-800">
                                {item.product?.product_name ??
                                  "Removed product"}
                              </span>
                            </div>
                          </td>
                          <td className="p-4 text-sm">
                            {item.product
                              ? naira(item.product.product_price)
                              : "—"}
                          </td>
                          <td className="p-4">
                            <QuantityEditor
                              value={item.quantity}
                              disabled={savingQty}
                              onSave={(quantity) =>
                                run(
                                  updateItem({
                                    id,
                                    productId: item.product_id,
                                    quantity,
                                  }),
                                  "Could not update the quantity.",
                                )
                              }
                            />
                          </td>
                          <td className="p-4 text-sm font-medium">
                            {naira(item.line_total)}
                          </td>
                          <td className="p-4">
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}
                            >
                              {label}
                            </span>
                          </td>
                          <td className="p-4">
                            <button
                              type="button"
                              aria-label="Remove from list"
                              onClick={() => handleRemove(item)}
                              className="rounded p-2 hover:bg-gray-100"
                            >
                              <TrashIcon className="h-4 w-4 text-red-900" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4">
              <p className="mb-2 text-sm font-medium text-gray-700">
                Add a product to this list
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex-1">
                  <ProductPicker
                    value={pickProduct}
                    onChange={setPickProduct}
                    excludeIds={list.items.map((i) => String(i.product_id))}
                  />
                </div>
                <input
                  type="number"
                  min={1}
                  max={MAX_QTY}
                  value={pickQty}
                  aria-label="Quantity"
                  onChange={(e) => setPickQty(e.target.value)}
                  className="w-24 rounded-lg border border-gray-300 p-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={!pickProduct || adding}
                  className="rounded-lg bg-mainGreen px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                >
                  {adding ? "Adding…" : "Add to list"}
                </button>
              </div>
            </div>

            {editing && (
              <IngredientListForm
                list={list}
                onClose={() => setEditing(false)}
              />
            )}
          </>
        )}
      </div>
    </DefaultLayout>
  );
}

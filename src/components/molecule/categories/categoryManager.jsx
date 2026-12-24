import { useState } from "react";
import { toast } from "react-toastify";
import {
  useGetAdminCategoriesQuery,
  useAddCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} from "../../../services/api";

// Sub-categories are edited as text, one per line:
//   Rice: Long Grain Rice, Basmati Rice
//   Wheat
const toText = (subcategories = []) =>
  subcategories
    .map((sub) =>
      sub.subsubcategories?.length
        ? `${sub.name}: ${sub.subsubcategories.join(", ")}`
        : sub.name,
    )
    .join("\n");

const fromText = (text) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, ...rest] = line.split(":");
      return {
        name: name.trim(),
        subsubcategories: rest
          .join(":")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };
    })
    .filter((sub) => sub.name);

const errorMessage = (error, fallback) => error?.data?.message || fallback;

function EditModal({ category, onClose }) {
  const [updateCategory, { isLoading }] = useUpdateCategoryMutation();
  const [name, setName] = useState(category.category);
  const [subs, setSubs] = useState(toText(category.subcategories));

  const save = async (event) => {
    event.preventDefault();
    try {
      await updateCategory({
        id: category._id,
        name,
        subcategories: fromText(subs),
      }).unwrap();
      toast.success("Category saved");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Could not save the category"));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${category.category}`}
    >
      <form
        onSubmit={save}
        className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
      >
        <h2 className="text-lg font-semibold text-gray-900">Edit category</h2>

        <label className="mt-4 block text-sm font-medium text-gray-700">
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mt-1 w-full rounded-lg border border-gray-300 p-2 font-normal"
          />
        </label>
        {name.trim() !== category.category && (
          <p className="mt-1 text-xs text-amber-700">
            Products in this category will be moved to the new name.
          </p>
        )}

        <label className="mt-4 block text-sm font-medium text-gray-700">
          Sub-categories
          <textarea
            value={subs}
            onChange={(e) => setSubs(e.target.value)}
            rows={8}
            placeholder={"Rice: Long Grain Rice, Basmati Rice\nWheat"}
            className="mt-1 w-full rounded-lg border border-gray-300 p-2 font-mono text-sm font-normal"
          />
        </label>
        <p className="mt-1 text-xs text-gray-500">
          One per line. To add sub-sub-categories, put a colon after the name
          and separate them with commas.
        </p>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading || !name.trim()}
            className="rounded-lg bg-mainGreen px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {isLoading ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function CategoryManager({ department }) {
  const departmentSlug = department?.slug;
  const { data, isLoading, isError, refetch } =
    useGetAdminCategoriesQuery(departmentSlug);
  const [addCategory, { isLoading: adding }] = useAddCategoryMutation();
  const [updateCategory] = useUpdateCategoryMutation();
  const [deleteCategory] = useDeleteCategoryMutation();

  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const categories = data?.agriculturalCategories ?? [];

  const handleAdd = async (event) => {
    event.preventDefault();
    if (!newName.trim()) return;
    try {
      await addCategory({
        name: newName,
        ...(departmentSlug ? { department: departmentSlug } : {}),
      }).unwrap();
      setNewName("");
      toast.success("Category added");
    } catch (error) {
      toast.error(errorMessage(error, "Could not add the category"));
    }
  };

  const toggleVisible = async (category) => {
    setBusyId(category._id);
    try {
      await updateCategory({
        id: category._id,
        isActive: !category.isActive,
      }).unwrap();
      toast.success(
        category.isActive
          ? `${category.category} is now hidden from the shop`
          : `${category.category} is now visible in the shop`,
      );
    } catch (error) {
      toast.error(errorMessage(error, "Could not update the category"));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (category) => {
    if (
      !window.confirm(`Delete "${category.category}"? This cannot be undone.`)
    )
      return;
    setBusyId(category._id);
    try {
      await deleteCategory(category._id).unwrap();
      toast.success("Category deleted");
    } catch (error) {
      toast.error(errorMessage(error, "Could not delete the category"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="px-4 pb-10 md:px-10">
      <p className="max-w-2xl text-sm text-gray-600">
        {department ? (
          <>
            Categories shown to customers browsing the{" "}
            <span className="font-medium text-gray-900">{department.name}</span>{" "}
            department. Each department keeps its own list.{" "}
          </>
        ) : (
          <>These are the categories customers see in the shop. </>
        )}
        Switch a category off to hide it without deleting it; hidden categories
        can’t be picked for new products.
      </p>

      <form onSubmit={handleAdd} className="mt-5 flex max-w-xl gap-3">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name"
          aria-label="New category name"
          className="flex-1 rounded-lg border border-gray-300 bg-white p-2"
        />
        <button
          type="submit"
          disabled={adding || !newName.trim()}
          className="rounded-lg bg-mainGreen px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {adding ? "Adding…" : "Add category"}
        </button>
      </form>

      <div className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isLoading ? (
          <p className="p-6 text-sm text-gray-500">Loading categories…</p>
        ) : isError ? (
          <p className="p-6 text-sm text-red-700">
            Could not load categories.{" "}
            <button className="underline" onClick={refetch}>
              Retry
            </button>
          </p>
        ) : categories.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">
            No categories yet. Add your first one above.
          </p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {categories.map((category) => {
              const subCount = category.subcategories.length;
              const busy = busyId === category._id;
              return (
                <li
                  key={category._id}
                  className={`flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 ${
                    busy ? "opacity-60" : ""
                  }`}
                >
                  <div className="min-w-[10rem] flex-1">
                    <p
                      className={`font-medium ${
                        category.isActive ? "text-gray-900" : "text-gray-400"
                      }`}
                    >
                      {category.category}
                    </p>
                    <p className="text-xs text-gray-500">
                      {subCount} sub-categor{subCount === 1 ? "y" : "ies"}
                    </p>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={category.isActive}
                      disabled={busy}
                      onChange={() => toggleVisible(category)}
                      className="h-4 w-4 accent-mainGreen"
                    />
                    {category.isActive ? "Visible" : "Hidden"}
                  </label>

                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditing(category)}
                      disabled={busy}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(category)}
                      disabled={busy}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {editing && (
        <EditModal
          key={editing._id}
          category={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

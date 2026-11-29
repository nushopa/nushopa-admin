import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { TrashIcon, PencilIcon } from "@heroicons/react/24/outline";
import DefaultLayout from "../layouts/defaultLayout";
import {
  useGetIngredientListsQuery,
  useDeleteIngredientListMutation,
} from "../services/api";
import IngredientListForm from "../components/molecule/ingredients/IngredientListForm";
import { naira } from "../components/molecule/ingredients/format";

export default function Ingredients() {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useGetIngredientListsQuery();
  const [deleteList] = useDeleteIngredientListMutation();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);

  const lists = data?.lists ?? [];

  const handleDelete = async (list) => {
    if (
      !window.confirm(
        `Delete the whole list "${list.name}"? This cannot be undone.`,
      )
    )
      return;
    try {
      const res = await deleteList(list._id).unwrap();
      toast.success(res?.message || "List deleted.");
    } catch (err) {
      toast.error(err?.data?.message || "Could not delete the list.");
    }
  };

  return (
    <DefaultLayout>
      <div className="mx-auto w-[96%] py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-workSans text-xl font-medium text-[#212323]">
              Ingredient lists
            </h1>
            <p className="text-sm text-gray-500">
              Suggested cooking lists customers can add to their cart in one
              tap.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="rounded-lg bg-mainGreen px-4 py-2 text-sm font-medium text-white"
          >
            Create list
          </button>
        </div>

        {isLoading ? (
          <p className="py-16 text-center text-gray-500">Loading…</p>
        ) : isError ? (
          <div className="py-16 text-center">
            <p className="mb-3 text-gray-600">Couldn&apos;t load the lists.</p>
            <button
              type="button"
              onClick={refetch}
              className="rounded-lg border px-4 py-2 text-sm"
            >
              Retry
            </button>
          </div>
        ) : lists.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 py-16 text-center">
            <p className="text-gray-600">No ingredient lists yet.</p>
            <p className="mt-1 text-sm text-gray-400">
              Use “Create list” to make the first one.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white shadow">
            <table className="w-full min-w-max table-auto text-left">
              <thead>
                <tr className="bg-blue-gray-50/50 text-sm text-gray-600">
                  {[
                    "Name",
                    "Items",
                    "Estimated total",
                    "Status",
                    "Created",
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
                {lists.map((list) => (
                  <tr
                    key={list._id}
                    onClick={() => navigate(`/ingredients/${list._id}`)}
                    className="cursor-pointer border-b border-blue-gray-50 hover:bg-greenWhite"
                  >
                    <td className="p-4">
                      <div className="font-semibold text-gray-800">
                        {list.name}
                      </div>
                      {list.description && (
                        <div className="max-w-xs truncate text-xs text-gray-500">
                          {list.description}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-sm">{list.item_count}</td>
                    <td className="p-4 text-sm">
                      {naira(list.estimated_total)}
                    </td>
                    <td className="p-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          list.is_active
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {list.is_active ? "Active" : "Draft"}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-gray-500">
                      {new Date(list.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        aria-label={`Edit ${list.name}`}
                        onClick={() => setEditing(list)}
                        className="p-2 hover:bg-gray-100 rounded"
                      >
                        <PencilIcon className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${list.name}`}
                        onClick={() => handleDelete(list)}
                        className="p-2 hover:bg-gray-100 rounded"
                      >
                        <TrashIcon className="h-4 w-4 text-red-900" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {creating && (
        <IngredientListForm
          onClose={() => setCreating(false)}
          onSaved={(list) => list?._id && navigate(`/ingredients/${list._id}`)}
        />
      )}
      {editing && (
        <IngredientListForm list={editing} onClose={() => setEditing(null)} />
      )}
    </DefaultLayout>
  );
}

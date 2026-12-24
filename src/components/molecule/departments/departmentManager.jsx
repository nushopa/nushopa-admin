import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  useGetDepartmentsQuery,
  useAddDepartmentMutation,
  useUpdateDepartmentMutation,
} from "../../../services/api";
import { CategoryManager } from "../categories/categoryManager";

const slugify = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const STATUSES = ["draft", "live", "hidden"];
const NO_DEPARTMENTS = [];

const STATUS_STYLES = {
  live: "bg-green-100 text-green-800",
  draft: "bg-amber-100 text-amber-800",
  hidden: "bg-gray-200 text-gray-600",
};

const errorMessage = (error, fallback) =>
  error?.data?.message ||
  error?.data?.errors?.[0]?.message ||
  error?.data?.error ||
  fallback;

const EMPTY_FORM = {
  name: "",
  slug: "",
  status: "draft",
  sortOrder: 0,
  minOrder: 5000,
  imageUrl: "",
  usesBranchPicker: false,
  tracksStock: true,
  needsPrescription: false,
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
        STATUS_STYLES[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status}
    </span>
  );
}

function DepartmentFields({ form, setForm, lockSlugAndStatus }) {
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-medium text-gray-700">
        Name
        <input
          value={form.name}
          onChange={(e) => {
            const name = e.target.value;
            setForm((prev) => ({
              ...prev,
              name,
              // Keep the slug in step until the admin edits it by hand.
              slug:
                prev._slugTouched || prev.slug !== slugify(prev.name)
                  ? prev.slug
                  : slugify(name),
            }));
          }}
          required
          placeholder="e.g. Health & Beauty"
          className="mt-1 w-full rounded-lg border border-gray-300 p-2 font-normal"
        />
      </label>

      <label className="block text-sm font-medium text-gray-700">
        URL slug
        <input
          value={form.slug}
          onChange={(e) =>
            setForm((prev) => ({
              ...prev,
              slug: slugify(e.target.value),
              _slugTouched: true,
            }))
          }
          required
          disabled={lockSlugAndStatus}
          placeholder="health-beauty"
          pattern="[a-z0-9-]+"
          className="mt-1 w-full rounded-lg border border-gray-300 p-2 font-mono text-sm font-normal disabled:bg-gray-100 disabled:text-gray-500"
        />
        <span className="mt-1 block text-xs font-normal text-gray-500">
          Lowercase letters, numbers and dashes only. Used in API calls.
        </span>
      </label>

      <label className="block text-sm font-medium text-gray-700">
        Status
        <select
          value={form.status}
          onChange={(e) => set("status", e.target.value)}
          disabled={lockSlugAndStatus}
          className="mt-1 w-full rounded-lg border border-gray-300 bg-white p-2 font-normal disabled:bg-gray-100 disabled:text-gray-500"
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status === "live"
                ? "Live (visible on web & mobile)"
                : status === "draft"
                  ? "Draft (hidden from customers)"
                  : "Hidden"}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium text-gray-700">
        Display order
        <input
          type="number"
          value={form.sortOrder}
          onChange={(e) => set("sortOrder", Number(e.target.value))}
          className="mt-1 w-full rounded-lg border border-gray-300 p-2 font-normal"
        />
      </label>

      <label className="block text-sm font-medium text-gray-700">
        Minimum order (₦)
        <input
          type="number"
          min={0}
          value={form.minOrder}
          onChange={(e) => set("minOrder", Number(e.target.value))}
          className="mt-1 w-full rounded-lg border border-gray-300 p-2 font-normal"
        />
      </label>

      <label className="block text-sm font-medium text-gray-700">
        Image URL
        <input
          value={form.imageUrl}
          onChange={(e) => set("imageUrl", e.target.value)}
          placeholder="https://…"
          className="mt-1 w-full rounded-lg border border-gray-300 p-2 font-normal"
        />
      </label>

      <div className="flex flex-wrap gap-x-6 gap-y-2 sm:col-span-2">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={form.usesBranchPicker}
            onChange={(e) => set("usesBranchPicker", e.target.checked)}
            className="h-4 w-4 accent-mainGreen"
          />
          Customers pick a branch
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={form.tracksStock}
            onChange={(e) => set("tracksStock", e.target.checked)}
            className="h-4 w-4 accent-mainGreen"
          />
          Tracks stock
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={form.needsPrescription}
            onChange={(e) => set("needsPrescription", e.target.checked)}
            className="h-4 w-4 accent-mainGreen"
          />
          Needs prescription
        </label>
      </div>

      {lockSlugAndStatus && (
        <p className="text-xs text-amber-700 sm:col-span-2">
          Groceries is the default department for older apps, so its slug and
          status can’t be changed.
        </p>
      )}
    </div>
  );
}

function EditDepartmentModal({ department, onClose }) {
  const [updateDepartment, { isLoading }] = useUpdateDepartmentMutation();
  const locked = department.slug === "groceries";
  const [form, setForm] = useState({
    ...EMPTY_FORM,
    name: department.name,
    slug: department.slug,
    status: department.status,
    sortOrder: department.sortOrder ?? 0,
    minOrder: department.minOrder ?? 0,
    imageUrl: department.imageUrl ?? "",
    usesBranchPicker: Boolean(department.usesBranchPicker),
    tracksStock: department.tracksStock !== false,
    needsPrescription: Boolean(department.needsPrescription),
  });

  const save = async (event) => {
    event.preventDefault();
    try {
      await updateDepartment({
        id: department._id,
        name: form.name,
        slug: form.slug,
        status: form.status,
        sortOrder: form.sortOrder,
        minOrder: form.minOrder,
        imageUrl: form.imageUrl,
        usesBranchPicker: form.usesBranchPicker,
        tracksStock: form.tracksStock,
        needsPrescription: form.needsPrescription,
      }).unwrap();
      toast.success("Department saved");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Could not save the department"));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${department.name}`}
    >
      <form
        onSubmit={save}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
      >
        <h2 className="text-lg font-semibold text-gray-900">Edit department</h2>
        <div className="mt-4">
          <DepartmentFields
            form={form}
            setForm={setForm}
            lockSlugAndStatus={locked}
          />
        </div>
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
            disabled={isLoading || !form.name.trim() || !form.slug}
            className="rounded-lg bg-mainGreen px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {isLoading ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function DepartmentManager() {
  const { data, isLoading, isError, refetch } = useGetDepartmentsQuery();
  const [addDepartment, { isLoading: adding }] = useAddDepartmentMutation();
  const [updateDepartment] = useUpdateDepartmentMutation();

  const [form, setForm] = useState(EMPTY_FORM);
  const [showAdd, setShowAdd] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const departments = data?.departments ?? NO_DEPARTMENTS;

  const selected = useMemo(
    () => departments.find((d) => d.slug === selectedSlug) ?? null,
    [departments, selectedSlug],
  );

  // Open the first department (usually Groceries) so its categories show.
  useEffect(() => {
    if (!departments.length) return;
    if (!departments.some((d) => d.slug === selectedSlug)) {
      setSelectedSlug(departments[0].slug);
    }
  }, [departments, selectedSlug]);

  const handleAdd = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.slug) return;
    try {
      await addDepartment({
        name: form.name,
        slug: form.slug,
        status: form.status,
        sortOrder: form.sortOrder,
        minOrder: form.minOrder,
        imageUrl: form.imageUrl || undefined,
        usesBranchPicker: form.usesBranchPicker,
        tracksStock: form.tracksStock,
        needsPrescription: form.needsPrescription,
      }).unwrap();
      toast.success("Department added");
      setSelectedSlug(form.slug);
      setForm(EMPTY_FORM);
      setShowAdd(false);
    } catch (error) {
      toast.error(errorMessage(error, "Could not add the department"));
    }
  };

  const quickSetStatus = async (department, status) => {
    setBusyId(department._id);
    try {
      await updateDepartment({ id: department._id, status }).unwrap();
      toast.success(`${department.name} is now ${status}`);
    } catch (error) {
      toast.error(errorMessage(error, "Could not update the department"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="px-4 pb-10 md:px-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-2xl text-sm text-gray-600">
          Departments group the shop on the web and mobile apps. Only{" "}
          <span className="font-medium text-gray-900">Live</span> departments
          appear to customers; drafts and hidden ones stay here for you. Each
          department has its own categories — pick one below to manage them.
        </p>
        <button
          type="button"
          onClick={() => setShowAdd((open) => !open)}
          className="rounded-lg bg-mainGreen px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          {showAdd ? "Close" : "New department"}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="mt-5 rounded-xl border border-gray-200 bg-white p-5"
        >
          <h2 className="text-base font-semibold text-gray-900">
            Add department
          </h2>
          <div className="mt-4">
            <DepartmentFields
              form={form}
              setForm={setForm}
              lockSlugAndStatus={false}
            />
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setForm(EMPTY_FORM);
                setShowAdd(false);
              }}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={adding || !form.name.trim() || !form.slug}
              className="rounded-lg bg-mainGreen px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {adding ? "Adding…" : "Add department"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isLoading ? (
          <p className="p-6 text-sm text-gray-500">Loading departments…</p>
        ) : isError ? (
          <p className="p-6 text-sm text-red-700">
            Could not load departments.{" "}
            <button className="underline" onClick={refetch}>
              Retry
            </button>
          </p>
        ) : departments.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">
            No departments yet. Add your first one above.
          </p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {departments.map((department) => {
              const busy = busyId === department._id;
              const active = department.slug === selected?.slug;
              return (
                <li
                  key={department._id}
                  className={`flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 ${
                    busy ? "opacity-60" : ""
                  } ${active ? "bg-mainGreen/5" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSlug(department.slug)}
                    className="flex min-w-[12rem] flex-1 items-center gap-3 text-left"
                    aria-pressed={active}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold uppercase ${
                        active
                          ? "bg-mainGreen text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {department.name.slice(0, 1)}
                    </span>
                    <span>
                      <span className="block font-medium text-gray-900">
                        {department.name}
                      </span>
                      <span className="block font-mono text-xs text-gray-500">
                        {department.slug}
                      </span>
                    </span>
                  </button>

                  <StatusBadge status={department.status} />

                  <p className="text-xs text-gray-500">
                    min ₦{Number(department.minOrder ?? 0).toLocaleString()} ·
                    order {department.sortOrder ?? 0}
                  </p>

                  <div className="flex items-center gap-2">
                    {department.slug !== "groceries" &&
                      (department.status === "live" ? (
                        <button
                          type="button"
                          onClick={() => quickSetStatus(department, "hidden")}
                          disabled={busy}
                          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                          Hide
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => quickSetStatus(department, "live")}
                          disabled={busy}
                          className="rounded-lg border border-green-300 px-3 py-1.5 text-sm text-green-700 hover:bg-green-50 disabled:opacity-50"
                        >
                          Go live
                        </button>
                      ))}
                    <button
                      type="button"
                      onClick={() => setEditing(department)}
                      disabled={busy}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedSlug(department.slug)}
                      className="rounded-lg border border-mainGreen px-3 py-1.5 text-sm text-mainGreen hover:bg-mainGreen/5"
                    >
                      Categories
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {selected && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900">
            {selected.name} categories
          </h2>
          <div className="-mx-4 mt-2 border-t border-gray-200 pt-4 md:-mx-10">
            <CategoryManager key={selected.slug} department={selected} />
          </div>
        </section>
      )}

      {editing && (
        <EditDepartmentModal
          key={editing._id}
          department={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

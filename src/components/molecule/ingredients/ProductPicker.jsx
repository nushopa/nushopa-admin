import { useEffect, useMemo, useRef, useState } from "react";
import { useGetProductsQuery } from "../../../services/api";
import { naira } from "./format";

const productCache = new Map();
export const getCachedProduct = (id) => productCache.get(String(id)) || null;

const useDebounced = (value, ms = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
};

export default function ProductPicker({
  value,
  onChange,
  excludeIds = [],
  disabled = false,
  id,
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const search = useDebounced(query.trim());

  const { data, isFetching, isError, refetch } = useGetProductsQuery({
    page: 1,
    limit: 30,
    search,
  });

  const results = useMemo(() => data?.products ?? [], [data]);
  useEffect(() => {
    results.forEach((p) => productCache.set(String(p._id), p));
  }, [results]);

  const selected = value ? getCachedProduct(value) : null;

  const matches = useMemo(() => {
    const excluded = new Set(excludeIds.map(String));
    return results.filter((p) => !excluded.has(String(p._id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results, excludeIds.join(",")]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target))
        setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const pick = (product) => {
    productCache.set(String(product._id), product);
    onChange(product._id, product);
    setQuery("");
    setOpen(false);
  };

  const clear = () => {
    onChange("", null);
    setQuery("");
  };

  return (
    <div ref={rootRef} className="relative">
      {selected && !open ? (
        <div className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white p-2 text-sm">
          {selected.product_image && (
            <img
              src={selected.product_image}
              alt=""
              className="h-8 w-8 rounded object-cover"
            />
          )}
          <span className="min-w-0 flex-1 truncate">
            {selected.product_name}
          </span>
          <button
            type="button"
            onClick={clear}
            disabled={disabled}
            className="text-xs text-red-600 hover:underline"
          >
            Change
          </button>
        </div>
      ) : (
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          value={query}
          disabled={disabled}
          placeholder="Search products in the store…"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "Enter" && open && matches.length > 0) {
              e.preventDefault();
              pick(matches[0]);
            }
          }}
          className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm outline-none focus:border-mainGreen"
        />
      )}

      {open && !selected && (
        <ul
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg"
        >
          {isFetching && matches.length === 0 ? (
            <li className="px-3 py-3 text-sm text-gray-500">Searching…</li>
          ) : matches.length === 0 ? (
            <li className="px-3 py-3 text-sm text-gray-500">
              {query
                ? "No product in the store matches that."
                : "No more products to add."}
            </li>
          ) : (
            matches.map((p) => (
              <li key={p._id} role="option" aria-selected={false}>
                <button
                  type="button"
                  onClick={() => pick(p)}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-gray-50"
                >
                  {p.product_image ? (
                    <img
                      src={p.product_image}
                      alt=""
                      className="h-9 w-9 shrink-0 rounded object-cover"
                    />
                  ) : (
                    <span className="h-9 w-9 shrink-0 rounded bg-gray-100" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-gray-900">
                      {p.product_name}
                    </span>
                    <span className="block truncate text-xs text-gray-500">
                      {p.product_cat} · {naira(p.product_price)}
                      {p.out_of_stock && (
                        <span className="ml-1 text-red-600">out of stock</span>
                      )}
                      {p.is_disabled && (
                        <span className="ml-1 text-amber-700">
                          ordering disabled
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}

      {isError && (
        <p className="mt-1 text-xs text-red-600">
          Couldn&apos;t load products.{" "}
          <button type="button" onClick={refetch} className="underline">
            Retry
          </button>
        </p>
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { useGetProductsQuery } from "../../../services/api";
import { naira } from "./format";

/**
 * Search box over the products already in the store. Ingredient lists are
 * built only from these, so there is no free-text entry: type to filter, then
 * pick a product. `value` is the chosen product id ("" when nothing is picked).
 * `excludeIds` hides products already in the list.
 */
export default function ProductPicker({
  value,
  onChange,
  excludeIds = [],
  disabled = false,
  id,
}) {
  const { data, isLoading, isError } = useGetProductsQuery({
    page: 1,
    limit: 1000,
  });
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const allProducts = useMemo(() => data?.products ?? [], [data]);
  const selected = allProducts.find((p) => p._id === value) || null;

  const matches = useMemo(() => {
    const excluded = new Set(excludeIds.map(String));
    const q = query.trim().toLowerCase();
    return allProducts
      .filter((p) => !excluded.has(String(p._id)))
      .filter(
        (p) =>
          !q ||
          [
            p.product_name,
            p.product_cat,
            p.product_brand_name,
            p.product_sub_cat,
          ].some((field) =>
            String(field || "")
              .toLowerCase()
              .includes(q),
          ),
      )
      .slice()
      .sort((a, b) =>
        String(a.product_name).localeCompare(String(b.product_name)),
      )
      .slice(0, 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allProducts, query, excludeIds.join(",")]);

  // Close when clicking elsewhere.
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
    onChange(product._id);
    setQuery("");
    setOpen(false);
  };

  const clear = () => {
    onChange("");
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
          disabled={disabled || isLoading}
          placeholder={
            isLoading ? "Loading products…" : "Search products in the store…"
          }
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
          {matches.length === 0 ? (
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
          Couldn&apos;t load products.
        </p>
      )}
    </div>
  );
}

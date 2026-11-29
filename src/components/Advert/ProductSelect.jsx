import { useMemo } from "react";
import { useGetProductsQuery } from "../../services/api";

/**
 * Lets the admin optionally pick the product a popup promotion opens when a
 * customer taps it. An empty value means "no linked product": the promotion is
 * just an image/announcement and can be about anything.
 */
export default function ProductSelect({
  value,
  onChange,
  disabled = false,
  required = false,
}) {
  const { data, isLoading, isError } = useGetProductsQuery({
    page: 1,
    limit: 1000,
  });

  const products = useMemo(
    () =>
      (data?.products ?? [])
        .slice()
        .sort((a, b) =>
          String(a.product_name).localeCompare(String(b.product_name)),
        ),
    [data],
  );

  // Keep a previously linked product selectable even if it's not in the list
  // (e.g. beyond the first 1000 products).
  const hasValue = !value || products.some((p) => p._id === value);

  return (
    <div className="mb-4">
      <label
        htmlFor="advert-product"
        className="mb-1 block text-[11px] font-mono uppercase tracking-[2px] text-zinc-500"
      >
        {required ? "Opens product (required)" : "Opens product (optional)"}
      </label>
      <select
        id="advert-product"
        value={value}
        disabled={disabled || isLoading}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200"
      >
        <option value="">
          {isLoading
            ? "Loading products…"
            : required
              ? "Select a product…"
              : "No product — just show the promotion"}
        </option>
        {!hasValue && <option value={value}>Currently linked product</option>}
        {products.map((p) => (
          <option key={p._id} value={p._id}>
            {p.product_name}
            {p.is_disabled ? " (ordering disabled)" : ""}
            {p.out_of_stock ? " (out of stock)" : ""}
          </option>
        ))}
      </select>
      {isError && (
        <p className="mt-1 text-[11px] text-red-400">
          Couldn&apos;t load products. You can still upload without one.
        </p>
      )}
      <p className="mt-1 text-[11px] text-zinc-600">
        Leave this empty for any promotion that isn&apos;t about one product. If
        you pick one, customers who tap the popup go straight to it.
      </p>
    </div>
  );
}

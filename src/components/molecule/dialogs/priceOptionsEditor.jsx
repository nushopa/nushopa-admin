import { Button, Input, Typography } from "@material-tailwind/react";
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline";

// "<p><br></p>" and "<p>&nbsp;</p>" count as empty.
export const isEmptyHtml = (html) =>
  !String(html ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();

export const cheapestOption = (opts) =>
  opts.reduce((a, b) => (b.price < a.price ? b : a));

// Validates the editor rows and returns numbers ready for the API.
// Keeps each existing option's _id so carts and orders stay linked.
export function cleanPriceOptions(rows) {
  const options = [];
  const seen = new Set();

  for (const r of rows) {
    const label = String(r.label ?? "").trim();
    const cost_price = parseFloat(r.cost_price);
    const price = parseFloat(r.price);
    const units = r.units === "" || r.units == null ? 1 : parseFloat(r.units);
    const rawWeight = String(r.weight_kg ?? "").trim();
    const weight_kg = rawWeight === "" ? null : parseFloat(rawWeight);

    if (!label) {
      return {
        options: [],
        error: "Every price option needs a label (e.g. 2kg).",
      };
    }
    if (seen.has(label.toLowerCase())) {
      return { options: [], error: `Price option "${label}" is repeated.` };
    }
    seen.add(label.toLowerCase());

    if ([cost_price, price, units].some((n) => isNaN(n)) || units <= 0) {
      return { options: [], error: `Enter valid numbers for "${label}".` };
    }
    if (weight_kg !== null && (isNaN(weight_kg) || weight_kg < 0)) {
      return {
        options: [],
        error: `"${label}": enter a valid weight in kg (or leave blank).`,
      };
    }
    if (price <= cost_price) {
      return {
        options: [],
        error: `"${label}": price must be greater than cost price.`,
      };
    }

    options.push({
      ...(r._id ? { _id: r._id } : {}),
      label,
      cost_price,
      price,
      units,
      ...(weight_kg !== null ? { weight_kg } : {}),
    });
  }

  return { options, error: null };
}

export function PriceOptionsEditor({ options, onChange }) {
  const set = (i, patch) =>
    onChange(options.map((o, idx) => (idx === i ? { ...o, ...patch } : o)));

  // Typing a cost auto-fills price at +15%, unless the admin typed their own.
  const setCost = (i, value) => {
    const o = options[i];
    const prevAuto = (parseFloat(o.cost_price) * 1.15).toFixed(2);
    const next = parseFloat(value);
    const auto = isNaN(next) ? "" : (next * 1.15).toFixed(2);
    set(i, {
      cost_price: value,
      ...(!o.price || o.price === prevAuto ? { price: auto } : {}),
    });
  };

  return (
    <div className="-mb-2 rounded-lg border border-gray-300 p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Typography variant="h6">Price options (optional)</Typography>
          <Typography variant="small" className="text-gray-600">
            e.g. 2kg → ₦200, 10kg → ₦3,000. When set, these replace the single
            price above.
          </Typography>
        </div>
        <Button
          size="sm"
          variant="outlined"
          className="flex shrink-0 items-center gap-2"
          onClick={() =>
            onChange([
              ...options,
              { label: "", cost_price: "", price: "", units: 1, weight_kg: "" },
            ])
          }
        >
          <PlusIcon className="h-4 w-4" /> Add option
        </Button>
      </div>

      {options.map((o, i) => (
        <div key={o._id ?? i} className="mt-3 flex items-end gap-2">
          <Input
            label="Label (e.g. 2kg)"
            value={o.label}
            onChange={(e) => set(i, { label: e.target.value })}
          />
          <Input
            type="number"
            label="Cost ₦"
            value={o.cost_price}
            onChange={(e) => setCost(i, e.target.value)}
          />
          <Input
            type="number"
            label="Price ₦"
            value={o.price}
            onChange={(e) => set(i, { price: e.target.value })}
          />
          <Input
            type="number"
            label="Stock units used"
            value={o.units}
            onChange={(e) => set(i, { units: e.target.value })}
          />
          <Input
            type="number"
            label="Weight kg"
            value={o.weight_kg ?? ""}
            onChange={(e) => set(i, { weight_kg: e.target.value })}
          />
          <Button
            size="sm"
            variant="text"
            color="red"
            aria-label="Remove option"
            onClick={() => onChange(options.filter((_, idx) => idx !== i))}
          >
            <TrashIcon className="h-4 w-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}

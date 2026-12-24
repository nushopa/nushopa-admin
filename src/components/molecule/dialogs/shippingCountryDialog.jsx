import { useEffect, useState } from "react";
import {
  Button,
  Card,
  CardBody,
  Dialog,
  Input,
  Typography,
} from "@material-tailwind/react";
import { toast } from "react-toastify";
import {
  useAddShippingZoneMutation,
  useUpdateShippingZoneMutation,
} from "../../../services/api";
import { COUNTRIES, countryName } from "../../../lib/countries";

const EMPTY_FORM = {
  country: "",
  ratePerKg: "",
  handlingFee: "0",
  minKg: "10",
  active: true,
};

export function ShippingCountryDialog({ open, handleOpen, zone }) {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [addShippingZone, { isLoading: isAdding }] =
    useAddShippingZoneMutation();
  const [updateShippingZone, { isLoading: isUpdating }] =
    useUpdateShippingZoneMutation();

  useEffect(() => {
    if (!open) return;
    if (zone) {
      setFormData({
        country: zone.country ?? "",
        ratePerKg: String(zone.ratePerKg ?? ""),
        handlingFee: String(zone.handlingFee ?? 0),
        minKg: String(zone.minKg ?? 10),
        active: Boolean(zone.active),
      });
    } else {
      setFormData(EMPTY_FORM);
    }
  }, [open, zone]);

  const set = (name, value) =>
    setFormData((current) => ({ ...current, [name]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const country = formData.country.trim().toUpperCase();
    const ratePerKg = Number(formData.ratePerKg);
    const handlingFee = Number(formData.handlingFee || 0);
    const minKg = Number(formData.minKg || 10);

    if (!/^[A-Z]{2}$/.test(country) || country === "NG") {
      toast.error("Select a shipping country other than Nigeria.");
      return;
    }
    if (!Number.isFinite(ratePerKg) || ratePerKg < 0) {
      toast.error("Enter a valid non-negative rate per kg.");
      return;
    }
    if (!Number.isFinite(handlingFee) || handlingFee < 0) {
      toast.error("Enter a valid non-negative handling fee.");
      return;
    }
    if (!Number.isFinite(minKg) || minKg < 1) {
      toast.error("Minimum billable weight must be at least 1 kg.");
      return;
    }

    const payload = {
      country,
      ratePerKg,
      handlingFee,
      minKg,
      active: formData.active,
    };

    try {
      if (zone?._id) {
        await updateShippingZone({ id: zone._id, ...payload }).unwrap();
        toast.success("Shipping country updated.");
      } else {
        await addShippingZone(payload).unwrap();
        toast.success("Shipping country added.");
      }
      handleOpen(false);
    } catch (error) {
      console.error("Could not save shipping country:", error);
      toast.error(
        error?.data?.message || "Could not save the shipping country.",
      );
    }
  };

  const busy = isAdding || isUpdating;
  const countryOptions = COUNTRIES.filter((item) => item.code !== "NG");
  if (
    zone?.country &&
    zone.country !== "NG" &&
    !countryOptions.some((item) => item.code === zone.country)
  ) {
    countryOptions.unshift({
      code: zone.country,
      name: countryName(zone.country),
    });
  }

  return (
    <Dialog
      size="md"
      open={open}
      handler={handleOpen}
      className="bg-transparent shadow-none"
    >
      <Card className="mx-auto w-full max-w-full">
        <form onSubmit={handleSubmit}>
          <CardBody className="flex flex-col gap-4">
            <Typography variant="h4" color="blue-gray">
              {zone ? "Edit shipping country" : "Add shipping country"}
            </Typography>
            <Typography variant="small" color="gray">
              Customers can choose this country as a delivery destination.
              Export shipping is charged by billable weight (kg).
            </Typography>

            <div>
              <label
                htmlFor="shipping-country"
                className="mb-1.5 block text-sm font-medium text-blue-gray-700"
              >
                Country*
              </label>
              <select
                id="shipping-country"
                value={formData.country}
                onChange={(event) => set("country", event.target.value)}
                required
                className="w-full rounded-lg border border-blue-gray-200 bg-white px-3 py-3 text-blue-gray-700 outline-none focus:border-mainGreen"
              >
                <option value="" disabled>
                  Select a country
                </option>
                {countryOptions.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name} ({item.code})
                  </option>
                ))}
              </select>
              <Typography variant="small" color="gray" className="mt-1">
                Type to search by country name. Nigeria is served by local
                delivery.
              </Typography>
            </div>

            <div className="flex gap-3">
              <div className="w-1/2">
                <Input
                  label="Rate per kg (₦)"
                  type="number"
                  min="0"
                  step="1"
                  size="lg"
                  value={formData.ratePerKg}
                  onChange={(event) => set("ratePerKg", event.target.value)}
                  required
                />
              </div>
              <div className="w-1/2">
                <Input
                  label="Handling fee (₦)"
                  type="number"
                  min="0"
                  step="1"
                  size="lg"
                  value={formData.handlingFee}
                  onChange={(event) => set("handlingFee", event.target.value)}
                />
              </div>
            </div>

            <Input
              label="Minimum billable weight (kg)"
              type="number"
              min="1"
              step="1"
              size="lg"
              value={formData.minKg}
              onChange={(event) => set("minKg", event.target.value)}
            />

            <Typography variant="small" color="gray">
              Billable weight = max(actual shipment weight, minimum kg). Export
              fee = billable weight × rate per kg + handling fee. Actual weight
              comes from each product or size option weight in Products; if
              missing, the size label (e.g. 10kg) or 1 kg is used.
            </Typography>

            <label className="flex items-center gap-3 text-sm text-gray-800">
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(event) => set("active", event.target.checked)}
              />
              Active — show this country at checkout
            </label>

            <div className="flex justify-end gap-3">
              <Button
                variant="text"
                type="button"
                onClick={() => handleOpen(false)}
              >
                Cancel
              </Button>
              <Button className="bg-mainGreen" type="submit" disabled={busy}>
                {busy
                  ? "Saving…"
                  : zone
                    ? "Save shipping country"
                    : "Add shipping country"}
              </Button>
            </div>
          </CardBody>
        </form>
      </Card>
    </Dialog>
  );
}

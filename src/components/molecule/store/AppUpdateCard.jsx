import { useEffect, useState } from "react";
import { Card, Button, Switch, Typography } from "@material-tailwind/react";
import { toast } from "react-toastify";
import {
  useGetAppUpdatePolicyQuery,
  useUpdateAppUpdatePolicyMutation,
} from "../../../services/api";

const MAX_MESSAGE = 300;
const VERSION_PATTERN = /^\d+(\.\d+){0,2}$/;

/**
 * Backend-controlled force update for the mobile app. While enabled, any
 * installed app below the minimum version is blocked until the user updates.
 */
export function AppUpdateCard() {
  const { data, isLoading, isError, refetch } = useGetAppUpdatePolicyQuery();
  const [updatePolicy, { isLoading: saving }] =
    useUpdateAppUpdatePolicyMutation();

  const [enabled, setEnabled] = useState(false);
  const [minimumVersion, setMinimumVersion] = useState("");
  const [message, setMessage] = useState("");
  const [androidStoreUrl, setAndroidStoreUrl] = useState("");
  const [iosStoreUrl, setIosStoreUrl] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!data || dirty) return;
    setEnabled(data.force_update === true);
    setMinimumVersion(data.minimum_version || "");
    setMessage(data.message || "");
    setAndroidStoreUrl(data.android_store_url || "");
    setIosStoreUrl(data.ios_store_url || "");
  }, [data, dirty]);

  const save = async () => {
    const version = minimumVersion.trim();
    if (enabled && !version) {
      toast.error("Enter the minimum required app version.");
      return;
    }
    if (version && !VERSION_PATTERN.test(version)) {
      toast.error("Minimum version must look like 1.2.3.");
      return;
    }
    if (enabled && !data?.force_update) {
      const ok = window.confirm(
        `Force all mobile app versions below ${version} to update before they can continue?`,
      );
      if (!ok) return;
    }

    try {
      const res = await updatePolicy({
        force_update: enabled,
        minimum_version: version,
        message: message.trim(),
        android_store_url: androidStoreUrl.trim(),
        ios_store_url: iosStoreUrl.trim(),
      }).unwrap();
      setDirty(false);
      toast.success(res?.message || "App update policy saved.");
    } catch (err) {
      toast.error(
        err?.data?.message || "Could not save the app update policy.",
      );
    }
  };

  const isForced = data?.force_update === true;

  return (
    <Card
      className={`mb-6 p-4 border ${
        isError
          ? "border-amber-300 bg-amber-50"
          : isForced
            ? "border-red-300 bg-red-50"
            : "border-gray-200 bg-white"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Typography variant="h6" color="blue-gray" className="font-workSans">
            Mobile app force update:{" "}
            {isLoading ? (
              "…"
            ) : isError ? (
              "status unavailable"
            ) : isForced ? (
              <span className="text-red-700">
                Required below v{data?.minimum_version}
              </span>
            ) : (
              <span className="text-green-700">Off</span>
            )}
          </Typography>
          <Typography variant="small" className="font-normal text-gray-600">
            {isForced
              ? `Users on app versions below ${data?.minimum_version} are blocked until they update from the store.`
              : "When enabled, users on older app versions must update before they can continue. Newer versions are unaffected."}
          </Typography>
        </div>

        {isError ? (
          <Button size="sm" variant="outlined" onClick={refetch}>
            Retry
          </Button>
        ) : (
          <Switch
            color="green"
            label={enabled ? "Force update on" : "Force update off"}
            checked={enabled}
            disabled={isLoading || saving}
            onChange={() => {
              setEnabled((prev) => !prev);
              setDirty(true);
            }}
            aria-label="Toggle mobile force update"
          />
        )}
      </div>

      {!isError && (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label
              htmlFor="app-minimum-version"
              className="block text-sm font-medium text-gray-700"
            >
              Minimum required version
            </label>
            <input
              id="app-minimum-version"
              type="text"
              value={minimumVersion}
              disabled={!enabled || saving}
              onChange={(e) => {
                setMinimumVersion(e.target.value);
                setDirty(true);
              }}
              placeholder="e.g. 1.2.0"
              className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm outline-none focus:border-mainGreen disabled:bg-gray-100"
            />
            <p className="mt-1 text-xs text-gray-500">
              Compare against the app&apos;s store version (expo.version), not
              the build number.
            </p>
          </div>

          <div>
            <label
              htmlFor="app-update-message"
              className="block text-sm font-medium text-gray-700"
            >
              Message shown to users (optional)
            </label>
            <input
              id="app-update-message"
              type="text"
              maxLength={MAX_MESSAGE}
              value={message}
              disabled={saving}
              onChange={(e) => {
                setMessage(e.target.value);
                setDirty(true);
              }}
              placeholder="Please update Nushopa to continue."
              className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm outline-none focus:border-mainGreen disabled:bg-gray-100"
            />
          </div>

          <div>
            <label
              htmlFor="app-android-store-url"
              className="block text-sm font-medium text-gray-700"
            >
              Android store URL
            </label>
            <input
              id="app-android-store-url"
              type="url"
              value={androidStoreUrl}
              disabled={saving}
              onChange={(e) => {
                setAndroidStoreUrl(e.target.value);
                setDirty(true);
              }}
              placeholder="https://play.google.com/store/apps/details?id=..."
              className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm outline-none focus:border-mainGreen disabled:bg-gray-100"
            />
          </div>

          <div>
            <label
              htmlFor="app-ios-store-url"
              className="block text-sm font-medium text-gray-700"
            >
              iOS App Store URL
            </label>
            <input
              id="app-ios-store-url"
              type="url"
              value={iosStoreUrl}
              disabled={saving}
              onChange={(e) => {
                setIosStoreUrl(e.target.value);
                setDirty(true);
              }}
              placeholder="https://apps.apple.com/app/id..."
              className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm outline-none focus:border-mainGreen disabled:bg-gray-100"
            />
          </div>
        </div>
      )}

      {!isError && (
        <div className="mt-3 flex justify-end">
          <Button
            size="sm"
            className="bg-mainGreen"
            disabled={isLoading || saving || !dirty}
            onClick={save}
          >
            {saving ? "Saving…" : "Save update policy"}
          </Button>
        </div>
      )}
    </Card>
  );
}

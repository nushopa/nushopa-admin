import { useEffect, useState } from "react";
import { ProductTable } from "../components/molecule/productTable/productTable";
import { useGetDepartmentsQuery } from "../services/api";
import DefaultLayout from "../layouts/defaultLayout";

const NO_DEPARTMENTS = [];
const ALL = "all";

export default function Landing() {
  const { data, isLoading, isError, refetch } = useGetDepartmentsQuery();
  const [selectedSlug, setSelectedSlug] = useState(null);

  const departments = data?.departments ?? NO_DEPARTMENTS;
  const selected =
    selectedSlug === ALL
      ? ALL
      : (departments.find((department) => department.slug === selectedSlug)
          ?.slug ??
        departments[0]?.slug ??
        ALL);

  useEffect(() => {
    if (departments.length && selectedSlug === null) {
      setSelectedSlug(departments[0].slug);
    }
  }, [departments, selectedSlug]);

  return (
    <DefaultLayout>
      <div className="text-[#212323] pl-4 md:pl-10 pt-6 text-xl font-medium font-workSans my-2">
        Product List
      </div>

      {isLoading ? (
        <p className="px-4 pb-4 text-sm text-gray-500 md:px-10">
          Loading departments…
        </p>
      ) : isError ? (
        <p className="px-4 pb-4 text-sm text-red-700 md:px-10">
          Could not load departments.{" "}
          <button className="underline" onClick={refetch}>
            Retry
          </button>
        </p>
      ) : departments.length > 0 ? (
        <div className="px-4 md:px-10">
          <p className="text-sm text-gray-600">
            Pick a department to view and adjust its products.
          </p>

          <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setSelectedSlug(ALL)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                selected === ALL
                  ? "border-mainGreen bg-mainGreen text-white"
                  : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              All
            </button>
            {departments.map((department) => {
              const active = department.slug === selected;
              return (
                <button
                  key={department._id}
                  type="button"
                  onClick={() => setSelectedSlug(department.slug)}
                  className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-mainGreen bg-mainGreen text-white"
                      : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {department.name}
                  {department.status !== "live"
                    ? ` (${department.status})`
                    : ""}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <ProductTable department={selected} />
    </DefaultLayout>
  );
}

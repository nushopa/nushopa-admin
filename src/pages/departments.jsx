import { DepartmentManager } from "../components/molecule/departments/departmentManager";
import DefaultLayout from "../layouts/defaultLayout";

export default function Departments() {
  return (
    <DefaultLayout>
      <div className="text-[#212323] pl-4 md:pl-10 pt-6 text-xl font-medium font-workSans my-2">
        Departments & Categories
      </div>
      <DepartmentManager />
    </DefaultLayout>
  );
}

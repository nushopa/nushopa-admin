import { CategoryManager } from "../components/molecule/categories/categoryManager";
import DefaultLayout from "../layouts/defaultLayout";

export default function Categories() {
  return (
    <DefaultLayout>
      <div className="text-[#212323] pl-4 md:pl-10 pt-6 text-xl font-medium font-workSans my-2">
        Categories
      </div>
      <CategoryManager />
    </DefaultLayout>
  );
}

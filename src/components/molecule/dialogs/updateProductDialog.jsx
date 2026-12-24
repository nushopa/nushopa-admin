import {
  Button,
  Dialog,
  Card,
  CardBody,
  Typography,
  Input,
} from "@material-tailwind/react";
import { useEffect, useMemo, useState } from "react";
import {
  useGetAdminCategoriesQuery,
  useGetDepartmentsQuery,
  useSingleProductQuery,
  useUpdateProductMutation,
} from "../../../services/api";
import { useAddImageMutation } from "../../../services/cloudinary";
import { TextEditorReact } from "../../editor";
import { $generateHtmlFromNodes } from "@lexical/html";
import {
  PriceOptionsEditor,
  cleanPriceOptions,
  isEmptyHtml,
} from "./priceOptionsEditor";

const ALT_SLOTS = [1, 2, 3];

const EMPTY_FORM = {
  productName: "",
  productBrandName: "",
  vendorName: "",
  vendorLocation: "",
  productAmount: "",
  productCostPrice: "",
  productImage: null,
  productQuantity: "",
  productWeightKg: "",
  altImages: [], // newly chosen files, by slot
};

export function UpdateProductForm({ handleOpen, open, productId }) {
  const {
    data: departmentData,
    isLoading: departmentsLoading,
    isError: departmentsError,
  } = useGetDepartmentsQuery();
  const departments = useMemo(
    () => departmentData?.departments ?? [],
    [departmentData],
  );

  // Load the product through RTK Query (GET product/:id, the same route the
  // product page uses). Re-fetch every time the dialog opens so the form
  // always shows the latest saved values.
  const { data: productData, isFetching: loadingProduct } =
    useSingleProductQuery(productId, {
      skip: !productId,
      refetchOnMountOrArgChange: true,
    });
  const product = productData?.product;

  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState("");
  const [selectedSubSubcategory, setSelectedSubSubcategory] = useState("");

  // The product's saved department, once departments are loaded.
  const originalDepartmentSlug = useMemo(() => {
    if (!product?.departmentId) return "";
    const id = String(product.departmentId);
    return (
      departments.find((department) => String(department._id) === id)?.slug ??
      ""
    );
  }, [product?.departmentId, departments]);

  // Point the picker at the product's own department (or the default one).
  useEffect(() => {
    if (!product) return;
    if (departmentsLoading || departmentsError) return;
    if (departments.length === 0) {
      setSelectedDepartment("");
      return;
    }
    const fallback =
      departments.find((department) => department.status === "live") ??
      departments[0];
    setSelectedDepartment(originalDepartmentSlug || fallback.slug);
  }, [
    product,
    departments,
    departmentsLoading,
    departmentsError,
    originalDepartmentSlug,
  ]);

  const waitingForDepartment =
    departmentsLoading || (departments.length > 0 && !selectedDepartment);
  const { data: categoryData } = useGetAdminCategoriesQuery(
    selectedDepartment || undefined,
    { skip: waitingForDepartment },
  );
  const agriculturalData = useMemo(
    () => categoryData?.agriculturalCategories ?? [],
    [categoryData],
  );
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [priceOptions, setPriceOptions] = useState([]);
  const [addImage] = useAddImageMutation();
  const [updateProduct, { isLoading }] = useUpdateProductMutation();
  const [uploading, setUploading] = useState(false);
  const [content, setContent] = useState("");
  // The saved description, passed to the editor so it opens with the text.
  const [initialDescription, setInitialDescription] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // What is currently saved, shown as thumbnails.
  const [currentImage, setCurrentImage] = useState("");
  const [currentAltImages, setCurrentAltImages] = useState([]);
  // Previews of newly chosen files.
  const [imagePreview, setImagePreview] = useState(null);
  const [altPreviews, setAltPreviews] = useState([]);

  const hasOptions = priceOptions.length > 0;

  // Fill the whole form from the saved product.
  useEffect(() => {
    if (!product) return;

    setSelectedCategory(product.product_cat ?? "");
    setSelectedSubcategory(product.product_sub_cat ?? "");
    setSelectedSubSubcategory(product.product_sub_sub_cat ?? "");
    setContent(product.product_des || "");
    setInitialDescription(product.product_des || "");
    setFormData({
      productName: product.product_name ?? "",
      productBrandName: product.product_brand_name ?? "",
      vendorName: product.vendor_name ?? "",
      vendorLocation: product.vendor_location ?? "",
      productAmount: product.product_price ?? "",
      productCostPrice: product.product_cost_price ?? "",
      productQuantity: product.product_total ?? "",
      productWeightKg:
        product.weight_kg != null ? String(product.weight_kg) : "",
      productImage: null,
      altImages: [],
    });
    setPriceOptions(
      (product.price_options ?? []).map((o) => ({
        _id: o._id,
        label: o.label,
        cost_price: String(o.cost_price),
        price: String(o.price),
        units: o.units ?? 1,
        weight_kg: o.weight_kg != null ? String(o.weight_kg) : "",
      })),
    );
    setCurrentImage(product.product_image ?? "");
    setCurrentAltImages(product.alt_image ?? []);
    setImagePreview(null);
    setAltPreviews([]);
    setErrorMessage("");
  }, [product]);

  // Clear everything when the dialog closes so the next product starts clean.
  useEffect(() => {
    if (!productId) {
      setFormData(EMPTY_FORM);
      setPriceOptions([]);
      setContent("");
      setInitialDescription("");
      setCurrentImage("");
      setCurrentAltImages([]);
      setImagePreview(null);
      setAltPreviews([]);
      setSelectedDepartment("");
      setSelectedCategory("");
      setSelectedSubcategory("");
      setSelectedSubSubcategory("");
      setErrorMessage("");
    }
  }, [productId]);

  const handleEditorChange = (editorState, editor) => {
    editorState.read(() => {
      setContent($generateHtmlFromNodes(editor));
    });
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    if (name === "productImage") {
      const file = files[0] || null;
      setFormData((prev) => ({ ...prev, productImage: file }));
      setImagePreview(file ? URL.createObjectURL(file) : null);
    } else if (name.startsWith("altImage")) {
      const i = parseInt(name.replace("altImage", ""), 10) - 1;
      const file = files[0] || null;

      setFormData((prev) => {
        const copy = [...prev.altImages];
        copy[i] = file;
        return { ...prev, altImages: copy };
      });
      setAltPreviews((prev) => {
        const copy = [...prev];
        copy[i] = file ? URL.createObjectURL(file) : null;
        return copy;
      });
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSelectCategory = (v) => {
    setSelectedCategory(v);
    setSelectedSubcategory("");
    setSelectedSubSubcategory("");
  };

  const handleSelectDepartment = (slug) => {
    setSelectedDepartment(slug);
    setSelectedCategory("");
    setSelectedSubcategory("");
    setSelectedSubSubcategory("");
  };

  const handleSelectSubcategory = (v) => {
    setSelectedSubcategory(v);
    setSelectedSubSubcategory("");
  };

  const isBlank = (v) => v === "" || v === null || v === undefined;

  const handleSubmit = async () => {
    setErrorMessage("");
    try {
      const weightText = String(formData.productWeightKg ?? "").trim();
      const productWeight = weightText === "" ? null : parseFloat(weightText);
      if (
        productWeight !== null &&
        (isNaN(productWeight) || productWeight < 0)
      ) {
        setErrorMessage("Enter a valid non-negative product weight in kg.");
        return;
      }

      // Validate first so nothing is uploaded on a bad form.
      const { options, error: optionsError } = cleanPriceOptions(priceOptions);
      if (optionsError) {
        setErrorMessage(optionsError);
        return;
      }

      if (!hasOptions) {
        const cost = parseFloat(formData.productCostPrice);
        const price = parseFloat(formData.productAmount);
        if (isNaN(cost) || isNaN(price) || price <= cost) {
          setErrorMessage("Product amount must be greater than cost price.");
          return;
        }
      }

      if (
        selectedDepartment &&
        originalDepartmentSlug &&
        selectedDepartment !== originalDepartmentSlug &&
        !selectedCategory
      ) {
        setErrorMessage("Choose a category for the new department.");
        return;
      }

      setUploading(true);

      // Replacement main image, only if one was chosen.
      let mainImageUrl = null;
      if (formData.productImage) {
        const res = await addImage(formData.productImage);
        mainImageUrl = res?.data?.secure_url;
        if (!mainImageUrl) {
          setErrorMessage("Main image upload failed. Please try again.");
          return;
        }
      }

      // Alt images: keep the saved image in each slot unless a new file was
      // chosen for that slot.
      const finalAlt = await Promise.all(
        ALT_SLOTS.map(async (_, i) => {
          const file = formData.altImages[i];
          if (file) {
            const res = await addImage(file);
            return res?.data?.secure_url || currentAltImages[i] || null;
          }
          return currentAltImages[i] || null;
        }),
      );

      const updateDataInfo = {
        id: productId,
        alt_image: finalAlt.filter(Boolean),
        price_options: options, // [] removes all options; _id keeps carts/orders linked
        weight_kg: productWeight,
      };

      if (!isBlank(formData.productName)) {
        updateDataInfo.product_name = formData.productName;
      }
      if (!isBlank(formData.productBrandName)) {
        updateDataInfo.product_brand_name = formData.productBrandName;
      }
      // Optional, but always sent so the admin can clear it too.
      updateDataInfo.vendor_name = (formData.vendorName ?? "").trim();
      updateDataInfo.vendor_location = (formData.vendorLocation ?? "").trim();
      if (mainImageUrl) updateDataInfo.product_image = mainImageUrl;
      if (!isBlank(formData.productQuantity)) {
        updateDataInfo.product_total = parseInt(formData.productQuantity, 10);
      }
      if (selectedDepartment) updateDataInfo.department = selectedDepartment;
      if (selectedCategory) updateDataInfo.product_cat = selectedCategory;
      if (selectedSubcategory) {
        updateDataInfo.product_sub_cat = selectedSubcategory;
      }
      if (selectedSubSubcategory) {
        updateDataInfo.product_sub_sub_cat = selectedSubSubcategory;
      }

      // Never send an empty description: it would overwrite the saved one.
      if (!isEmptyHtml(content)) updateDataInfo.product_des = content;

      // With options the server derives the base price from the cheapest one.
      if (!hasOptions) {
        if (!isBlank(formData.productAmount)) {
          updateDataInfo.product_price = parseFloat(formData.productAmount);
        }
        if (!isBlank(formData.productCostPrice)) {
          updateDataInfo.product_cost_price = parseFloat(
            formData.productCostPrice,
          );
        }
      }

      await updateProduct(updateDataInfo).unwrap();
      handleOpen(true);
    } catch (error) {
      console.error("Error submitting product:", error);
      setErrorMessage(
        error?.data?.message || "Failed to update product. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  };

  const subcategories =
    agriculturalData.find((c) => c.category === selectedCategory)
      ?.subcategories ?? [];
  const subsubcategories =
    subcategories.find((s) => s.name === selectedSubcategory)
      ?.subsubcategories ?? [];

  const busy = isLoading || uploading;

  return (
    <Dialog
      size="lg"
      open={open}
      handler={() => handleOpen(false)}
      className="bg-transparent shadow-none"
    >
      <Card className="mx-auto w-full max-w-full">
        <CardBody className="flex overflow-y-auto h-[30rem] flex-col gap-4">
          <Typography variant="h4" color="blue-gray">
            Update Product
          </Typography>

          {loadingProduct && !product && (
            <Typography variant="small" className="text-gray-600">
              Loading product...
            </Typography>
          )}

          {errorMessage && (
            <Typography variant="small" color="red">
              {errorMessage}
            </Typography>
          )}

          <div className="-mb-2 flex gap-3 w-full">
            <div className="w-1/2">
              <Typography variant="h6">Product Name</Typography>
              <Input
                label="Name"
                size="lg"
                name="productName"
                value={formData.productName}
                onChange={handleChange}
              />
            </div>
            <div className="w-1/2">
              <Typography variant="h6">Brand Name</Typography>
              <Input
                label="Brand Name"
                size="lg"
                name="productBrandName"
                value={formData.productBrandName}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="-mb-2 flex gap-3 w-full">
            <div className="w-1/2">
              <Typography variant="h6">
                Vendor Name{" "}
                <span className="text-sm font-normal text-gray-500">
                  (optional)
                </span>
              </Typography>
              <Input
                label="Vendor Name"
                size="lg"
                name="vendorName"
                value={formData.vendorName}
                onChange={handleChange}
              />
            </div>
            <div className="w-1/2">
              <Typography variant="h6">
                Vendor Location{" "}
                <span className="text-sm font-normal text-gray-500">
                  (optional)
                </span>
              </Typography>
              <Input
                label="Vendor Location"
                size="lg"
                name="vendorLocation"
                value={formData.vendorLocation}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="-mb-2 flex gap-3 w-full">
            <div className="w-1/3">
              <Typography variant="h6">Product cost price</Typography>
              <div className="relative">
                <Input
                  type="number"
                  size="lg"
                  disabled={hasOptions}
                  className="py-[.65rem] px-4 ps-9 pe-16 block w-ful border-gray-400 border shadow-sm rounded-lg text-sm"
                  placeholder="0.00"
                  name="productCostPrice"
                  value={formData.productCostPrice}
                  onChange={handleChange}
                />
                <div className="absolute inset-y-0 start-0 flex items-center pointer-events-none z-20 ps-4">
                  <span className="text-gray-500">&#8358;</span>
                </div>
                <div className="absolute inset-y-0 end-0 flex items-center pointer-events-none z-20 pe-4">
                  <span className="text-gray-500">NGN</span>
                </div>
              </div>
            </div>
            <div className="w-1/3">
              <Typography variant="h6">Product Amount</Typography>
              <div className="relative">
                <Input
                  type="number"
                  size="lg"
                  disabled={hasOptions}
                  className="py-[.65rem] px-4 ps-9 pe-16 block w-ful border-gray-400 border shadow-sm rounded-lg text-sm"
                  placeholder="0.00"
                  name="productAmount"
                  value={formData.productAmount}
                  onChange={handleChange}
                />
                <div className="absolute inset-y-0 start-0 flex items-center pointer-events-none z-20 ps-4">
                  <span className="text-gray-500">&#8358;</span>
                </div>
                <div className="absolute inset-y-0 end-0 flex items-center pointer-events-none z-20 pe-4">
                  <span className="text-gray-500">NGN</span>
                </div>
              </div>
            </div>
            <div className="w-full md:w-1/3">
              <Typography variant="h6">Total Quantity</Typography>
              <Input
                type="number"
                label="Quantity"
                size="lg"
                name="productQuantity"
                value={formData.productQuantity}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="-mb-2 w-full md:w-1/3">
            <Typography variant="h6">
              Weight (kg){" "}
              <span className="text-sm font-normal text-gray-500">
                (optional, for export shipping)
              </span>
            </Typography>
            <Input
              type="number"
              min="0"
              step="0.1"
              label="Weight kg"
              size="lg"
              name="productWeightKg"
              value={formData.productWeightKg}
              onChange={handleChange}
            />
          </div>

          <PriceOptionsEditor
            options={priceOptions}
            onChange={setPriceOptions}
          />

          {/* Main image: current one is shown; choose a file only to replace it */}
          <div className="-mb-2">
            <Typography variant="h6">Product Image</Typography>
            <div className="mb-2 flex items-center gap-3">
              {currentImage && (
                <div>
                  <img
                    src={currentImage}
                    alt="Current product"
                    className="h-24 w-24 object-cover rounded-lg border border-gray-300"
                  />
                  <Typography variant="small" className="text-gray-600">
                    Current
                  </Typography>
                </div>
              )}
              {imagePreview && (
                <div>
                  <img
                    src={imagePreview}
                    alt="New product preview"
                    className="h-24 w-24 object-cover rounded-lg border-2 border-green-600"
                  />
                  <Typography variant="small" className="text-green-700">
                    New
                  </Typography>
                </div>
              )}
            </div>
            <label htmlFor="update-file-input-main" className="sr-only">
              Choose file
            </label>
            <input
              type="file"
              id="update-file-input-main"
              accept="image/*"
              className="block w-full border border-gray-400 shadow-sm rounded-lg text-sm file:border-0 file:bg-gray-100 file:me-4 file:py-3 file:px-4"
              name="productImage"
              onChange={handleChange}
            />
            <Typography variant="small" className="text-gray-600">
              Leave empty to keep the current image.
            </Typography>
          </div>

          <div className="my-2 flex gap-3 w-full">
            {departments.length > 0 && (
              <div className="w-full md:w-1/3">
                <Typography variant="h6">Department</Typography>
                <select
                  className="w-full border border-gray-400 shadow-sm rounded-lg p-2"
                  value={selectedDepartment}
                  onChange={(e) => handleSelectDepartment(e.target.value)}
                >
                  {departments.map((department) => (
                    <option key={department._id} value={department.slug}>
                      {department.name}
                      {department.status !== "live"
                        ? ` (${department.status})`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="w-full md:w-1/3">
              <Typography variant="h6">Add category</Typography>
              <select
                className="w-full border border-gray-400 shadow-sm rounded-lg p-2"
                value={selectedCategory}
                onChange={(e) => handleSelectCategory(e.target.value)}
                disabled={waitingForDepartment}
              >
                <option value="">Select category</option>
                {/* keep the saved value selectable even if it was renamed/removed */}
                {selectedCategory &&
                  !agriculturalData.some(
                    (category) => category.category === selectedCategory,
                  ) && (
                    <option value={selectedCategory}>{selectedCategory}</option>
                  )}
                {agriculturalData.map((category) => (
                  <option key={category.category} value={category.category}>
                    {category.category}
                    {category.isActive ? "" : " (hidden)"}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-full md:w-1/3">
              <Typography variant="h6">Choose subcategory</Typography>
              <select
                className="w-full border border-gray-400 shadow-sm rounded-lg p-2"
                value={selectedSubcategory}
                onChange={(e) => handleSelectSubcategory(e.target.value)}
                disabled={!selectedCategory}
              >
                <option value="">Select subcategory</option>
                {/* keep the saved value selectable even if it was renamed/removed */}
                {selectedSubcategory &&
                  !subcategories.some(
                    (s) => s.name === selectedSubcategory,
                  ) && (
                    <option value={selectedSubcategory}>
                      {selectedSubcategory}
                    </option>
                  )}
                {subcategories.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-full md:w-1/3">
              <Typography variant="h6">Add subsubcategory</Typography>
              <select
                className="w-full border border-gray-400 shadow-sm rounded-lg p-2"
                value={selectedSubSubcategory}
                onChange={(e) => setSelectedSubSubcategory(e.target.value)}
                disabled={!selectedSubcategory}
              >
                <option value="">Select subsubcategory</option>
                {selectedSubSubcategory &&
                  !subsubcategories.includes(selectedSubSubcategory) && (
                    <option value={selectedSubSubcategory}>
                      {selectedSubSubcategory}
                    </option>
                  )}
                {subsubcategories.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Alt images: each slot keeps its saved image unless replaced */}
          <div className="-mb-2 flex gap-3 w-full">
            {ALT_SLOTS.map((index) => (
              <div key={index} className="w-full md:w-2/3">
                <Typography variant="h6">{`Alt Image${index}`}</Typography>
                <div className="mb-2 flex items-center gap-2">
                  {currentAltImages[index - 1] && (
                    <img
                      src={currentAltImages[index - 1]}
                      alt={`Current alt ${index}`}
                      className="h-16 w-16 object-cover rounded-lg border border-gray-300"
                    />
                  )}
                  {altPreviews[index - 1] && (
                    <img
                      src={altPreviews[index - 1]}
                      alt={`New alt ${index}`}
                      className="h-16 w-16 object-cover rounded-lg border-2 border-green-600"
                    />
                  )}
                </div>
                <label
                  htmlFor={`update-alt-file-input-${index}`}
                  className="sr-only"
                >
                  Choose file
                </label>
                <input
                  type="file"
                  id={`update-alt-file-input-${index}`}
                  accept="image/*"
                  className="block w-full border border-gray-400 shadow-sm rounded-lg text-sm file:border-0 file:bg-gray-100 file:me-4 file:py-3 file:px-4"
                  name={`altImage${index}`}
                  onChange={handleChange}
                />
              </div>
            ))}
          </div>

          <div>
            <Typography variant="h6">Add description </Typography>
            <div className="w-full max-w-3xl mx-auto mt-6 mb-20">
              {/* key remounts the editor per product so it reloads the text */}
              <TextEditorReact
                key={productId ?? "none"}
                initialHtml={initialDescription}
                handleEditorChange={handleEditorChange}
              />
            </div>
          </div>
        </CardBody>
        <Button
          variant="gradient"
          onClick={handleSubmit}
          fullWidth
          disabled={busy || loadingProduct}
        >
          {busy ? "Updating..." : "Update Product"}
        </Button>
      </Card>
    </Dialog>
  );
}

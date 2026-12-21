import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import DefaultLayout from "../layouts/defaultLayout";
import {
  useCreateStoryMutation,
  useDeleteStoryMutation,
  useGetStoriesQuery,
  useGetStoryQuery,
  //useGetIngredientListsQuery,
  useGetIngredientListQuery,
  useCreateIngredientListMutation,
  useUpdateIngredientListMutation,
  useUpdateStoryMutation,
} from "../services/api";
import StoryEditor from "../components/molecule/stories/StoryEditor";
import StoryIngredients from "../components/molecule/stories/StoryIngredients";

const blank = {
  title: "",
  excerpt: "",
  content: "",
  tags: "",
  status: "draft",
  metaTitle: "",
  metaDescription: "",
  authorName: "Nushopa Team",
  ingredientListId: "",
};
const fieldClass =
  "w-full rounded-lg border border-gray-300 bg-white p-3 text-sm outline-none focus:border-mainGreen";

export default function Stories() {
  const { data, isLoading, isError } = useGetStoriesQuery();
  const [createStory, createState] = useCreateStoryMutation();
  const [updateStory, updateState] = useUpdateStoryMutation();
  const [deleteStory] = useDeleteStoryMutation();
  const [createIngredientList] = useCreateIngredientListMutation();
  const [updateIngredientList] = useUpdateIngredientListMutation();
  const [ingredientRows, setIngredientRows] = useState([]);
  const [rowsDirty, setRowsDirty] = useState(false);
  const [editId, setEditId] = useState(null);
  const { currentData: selectedData } = useGetStoryQuery(editId, {
    skip: !editId,
  });
  const [form, setForm] = useState(blank);
  const [files, setFiles] = useState([]);
  const [removeImages, setRemoveImages] = useState(false);
  const [imageKey, setImageKey] = useState(0);
  const stories = data?.stories || [];
  const { data: attachedData, isFetching: attachedLoading } =
    useGetIngredientListQuery(form.ingredientListId, {
      skip: !form.ingredientListId,
    });
  const attachedList = attachedData?.list;

  // Show the products of the attached list so they can be edited here.
  useEffect(() => {
    if (rowsDirty) return;
    if (!form.ingredientListId) {
      setIngredientRows([]);
      return;
    }
    if (attachedList && attachedList._id === form.ingredientListId) {
      setIngredientRows(
        attachedList.items
          .filter((item) => item.product)
          .map((item) => ({
            product_id: String(item.product._id),
            quantity: item.quantity,
            name: item.product.product_name,
            price: item.product.product_price,
          })),
      );
    }
  }, [attachedList, form.ingredientListId, rowsDirty]);

  const existingImages = useMemo(() => {
    const story = selectedData?.story;
    return story?.images?.length
      ? story.images
      : story?.coverImage?.url
        ? [story.coverImage]
        : [];
  }, [selectedData]);

  useEffect(() => {
    if (!editId) return;
    if (selectedData?.story) {
      const story = selectedData.story;
      setForm({
        title: story.title || "",
        excerpt: story.excerpt || "",
        content: story.content || "",
        tags: story.tags?.join(", ") || "",
        status: story.status || "draft",
        metaTitle: story.metaTitle || "",
        metaDescription: story.metaDescription || "",
        authorName: story.authorName || "Nushopa Team",
        ingredientListId: story.ingredientListId || "",
      });
      setFiles([]);
      setRemoveImages(false);
      setImageKey((key) => key + 1);
    }
  }, [editId, selectedData]);

  const reset = () => {
    setEditId(null);
    setForm(blank);
    setIngredientRows([]);
    setRowsDirty(false);
    setFiles([]);
    setRemoveImages(false);
    setImageKey((key) => key + 1);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (files.length > 3) return toast.error("Choose no more than 3 images.");
    let ingredientListId = form.ingredientListId;
    try {
      if (rowsDirty) {
        const items = ingredientRows.map(({ product_id, quantity }) => ({
          product_id,
          quantity,
        }));
        if (items.length === 0) {
          ingredientListId = ""; // everything removed: detach the list
        } else if (ingredientListId) {
          await updateIngredientList({ id: ingredientListId, items }).unwrap();
        } else {
          const created = await createIngredientList({
            name: `${form.title.trim()} - ingredients`.slice(0, 100),
            is_active: true,
            items,
          }).unwrap();
          ingredientListId = created.list._id;
        }
      }
    } catch (error) {
      toast.error(
        error?.data?.message || "Could not save the story's ingredients.",
      );
      return;
    }
    const body = new FormData();
    Object.entries({ ...form, ingredientListId }).forEach(([key, value]) =>
      body.append(key, value),
    );
    files.forEach((file) => body.append("images", file));
    if (removeImages) body.append("removeImages", "true");
    try {
      if (editId) await updateStory({ id: editId, body }).unwrap();
      else await createStory(body).unwrap();
      toast.success(
        form.status === "published" ? "Story published." : "Draft saved.",
      );
      reset();
    } catch (error) {
      toast.error(error?.data?.message || "Could not save this story.");
    }
  };

  const edit = (story) => {
    setEditId(story._id);
    setForm(blank);
    setIngredientRows([]);
    setRowsDirty(false);
    setFiles([]);
    setRemoveImages(false);
  };

  const remove = async (story) => {
    if (!window.confirm(`Delete “${story.title}”? This cannot be undone.`))
      return;
    try {
      await deleteStory(story._id).unwrap();
      if (editId === story._id) reset();
      toast.success("Story deleted.");
    } catch (error) {
      toast.error(error?.data?.message || "Could not delete this story.");
    }
  };

  const busy = createState.isLoading || updateState.isLoading;
  const inputFiles = (event) => {
    const chosen = Array.from(event.target.files || []);
    if (chosen.length > 3) {
      toast.error("A story can have up to 3 images.");
      event.target.value = "";
      setFiles([]);
      return;
    }
    setFiles(chosen);
    setRemoveImages(false);
  };

  return (
    <DefaultLayout>
      <main className="mx-auto grid w-[96%] max-w-7xl gap-6 py-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
        <section className="rounded-xl bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Stories</h1>
              <p className="mt-1 text-sm text-gray-500">
                Write and publish updates for Nushopa customers.
              </p>
            </div>
            {editId && (
              <button
                type="button"
                onClick={reset}
                className="text-sm text-mainGreen"
              >
                New story
              </button>
            )}
          </div>
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-medium">
              Title
              <input
                required
                maxLength={120}
                className={`${fieldClass} mt-1`}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label className="block text-sm font-medium">
              Excerpt
              <textarea
                required
                maxLength={300}
                rows={2}
                className={`${fieldClass} mt-1`}
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              />
            </label>
            <div className="block text-sm font-medium">
              Story content
              <StoryEditor
                className="mt-1"
                value={form.content}
                onChange={(content) => setForm({ ...form, content })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                Tags, comma separated
                <input
                  className={`${fieldClass} mt-1`}
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                />
              </label>
              <label className="block text-sm font-medium">
                Author
                <input
                  className={`${fieldClass} mt-1`}
                  value={form.authorName}
                  onChange={(e) =>
                    setForm({ ...form, authorName: e.target.value })
                  }
                />
              </label>
            </div>
            <StoryIngredients
              rows={ingredientRows}
              loading={
                Boolean(form.ingredientListId) && attachedLoading && !rowsDirty
              }
              attachedListName={attachedList?.name || ""}
              onChange={(rows) => {
                setRowsDirty(true);
                setIngredientRows(rows);
              }}
            />
            <div className="rounded-lg border border-dashed p-4">
              <label className="block text-sm font-medium">
                Story images{" "}
                <span className="font-normal text-gray-500">
                  (up to 3; JPEG, PNG, GIF or WebP, 10 MB each)
                </span>
                <input
                  key={imageKey}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  multiple
                  className="mt-2 block w-full text-sm"
                  onChange={inputFiles}
                />
              </label>
              {existingImages.length > 0 && !removeImages && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {existingImages.map((image) => (
                    <img
                      key={image.publicId || image.url}
                      src={image.url}
                      alt={image.alt || "Current story image"}
                      className="h-16 w-20 rounded object-cover"
                    />
                  ))}
                  <button
                    type="button"
                    className="text-sm text-red-600"
                    onClick={() => setRemoveImages(true)}
                  >
                    Remove current images
                  </button>
                </div>
              )}
              {files.length > 0 && (
                <p className="mt-2 text-sm text-gray-600">
                  Selected: {files.map((file) => file.name).join(", ")}. Saving
                  replaces current images.
                </p>
              )}
              {removeImages && (
                <p className="mt-2 text-sm text-gray-600">
                  Current images will be removed when saved.
                </p>
              )}
            </div>
            <details className="rounded-lg border p-4">
              <summary className="cursor-pointer text-sm font-medium">
                Search metadata
              </summary>
              <div className="mt-4 space-y-3">
                <label className="block text-sm">
                  Meta title (up to 70 characters)
                  <input
                    maxLength={70}
                    className={`${fieldClass} mt-1`}
                    value={form.metaTitle}
                    onChange={(e) =>
                      setForm({ ...form, metaTitle: e.target.value })
                    }
                  />
                </label>
                <label className="block text-sm">
                  Meta description (up to 160 characters)
                  <textarea
                    maxLength={160}
                    rows={2}
                    className={`${fieldClass} mt-1`}
                    value={form.metaDescription}
                    onChange={(e) =>
                      setForm({ ...form, metaDescription: e.target.value })
                    }
                  />
                </label>
              </div>
            </details>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <label className="flex items-center gap-2 text-sm">
                Status
                <select
                  className="rounded-lg border p-2"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </label>
              <button
                disabled={busy}
                className="rounded-lg bg-mainGreen px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
              >
                {busy
                  ? "Saving…"
                  : editId
                    ? "Save changes"
                    : form.status === "published"
                      ? "Publish story"
                      : "Save draft"}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-xl bg-white p-5 shadow-sm md:p-7">
          <h2 className="mb-4 text-lg font-semibold">All stories</h2>
          {isLoading ? (
            <p className="py-8 text-sm text-gray-500">Loading stories…</p>
          ) : isError ? (
            <p className="py-8 text-sm text-red-600">Could not load stories.</p>
          ) : stories.length === 0 ? (
            <p className="py-8 text-sm text-gray-500">
              No stories yet. Write your first post.
            </p>
          ) : (
            <ul className="divide-y">
              {stories.map((story) => (
                <li
                  key={story._id}
                  className="flex items-start justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{story.title}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {story.status === "published" ? "Published" : "Draft"} ·{" "}
                      {new Date(story.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-3 text-sm">
                    <button
                      type="button"
                      className="text-mainGreen"
                      onClick={() => edit(story)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-red-600"
                      onClick={() => remove(story)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-5 rounded-lg bg-green-50 p-3 text-xs text-gray-600">
            Published stories appear on the Nushopa Stories page and in the
            Google sitemap.
          </p>
        </section>
      </main>
    </DefaultLayout>
  );
}

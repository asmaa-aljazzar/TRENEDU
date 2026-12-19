import api from "../../services/api";

export async function loadCategories({ request }) {
  const categories = new Map();
  let page = 1;
  let lastPage = 1;

  try {
    while (page <= lastPage) {
      const { data } = await api.get("/courses", {
        params: { page, per_page: 100 },
        signal: request.signal,
        headers: { Accept: "application/json" },
      });
      if (!Array.isArray(data?.data) || !Number.isSafeInteger(data.meta?.last_page)) {
        throw new Error("Invalid course catalog response");
      }
      for (const course of data.data) {
        const category = course.category;
        if (category?.id != null && category.name) categories.set(category.id, category);
      }
      lastPage = data.meta.last_page;
      page += 1;
    }
    return {
      categories: [...categories.values()].sort((first, second) => first.name.localeCompare(second.name)),
    };
  } catch (error) {
    if (request.signal.aborted) throw error;
    return { failed: true };
  }
}

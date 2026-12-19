import api from "../../services/api";

export const courseFilters = {
  pricing: { "": "All prices", free: "Free", paid: "Paid" },
  level: {
    "": "All levels",
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
    all_levels: "Suitable for all levels",
  },
  sort: { newest: "Newest", price_asc: "Price: low to high", price_desc: "Price: high to low" },
};

function readPositiveInteger(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : undefined;
}

function readOption(query, key, fallback) {
  const option = query.get(key);
  return Object.hasOwn(courseFilters[key], option) ? option : fallback;
}

export async function loadBrowseCourses({ request }) {
  const query = new URL(request.url).searchParams;
  const filters = {
    category_id: readPositiveInteger(query.get("category_id")),
    pricing: readOption(query, "pricing", ""),
    level: readOption(query, "level", ""),
    sort: readOption(query, "sort", "newest"),
  };

  try {
    const { data } = await api.get("/courses", {
      params: {
        ...filters,
        pricing: filters.pricing || undefined,
        level: filters.level || undefined,
        page: readPositiveInteger(query.get("page")) ?? 1,
        per_page: 9,
      },
      headers: { Accept: "application/json" },
      signal: request.signal,
    });
    if (!Array.isArray(data?.data) || !data.meta) throw new Error("Invalid catalog response");
    return { filters, result: data };
  } catch (error) {
    if (request.signal.aborted) throw error;
    return { filters, failed: true };
  }
}

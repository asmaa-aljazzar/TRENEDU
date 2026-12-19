// This file loads the list.
// Laravel returns lessons in order and paginates the response,
// so the loop fetches every page.
import { useEffect, useState } from "react";
import api from "../../../services/api";

export default function useCourseCurriculum(courseId) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const lessons = [];
        let lastPage = 1;

        for (let page = 1; page <= lastPage; page += 1) {
          const { data } = await api.get(`/student/courses/${courseId}/lessons`, {
            params: { page },
            signal: controller.signal,
          });

          lessons.push(...data.data);
          lastPage = data.meta.last_page;
        }

        if (!controller.signal.aborted) setResult({ courseId, lessons });
      } catch {
        if (!controller.signal.aborted) setResult({ courseId, error: true });
      }
    }

    load();
    return () => controller.abort();
  }, [courseId]);

  return result?.courseId === courseId ? result : null;
}

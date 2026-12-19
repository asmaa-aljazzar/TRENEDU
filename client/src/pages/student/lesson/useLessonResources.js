import { useEffect, useState } from "react";
import api from "../../../services/api";

export default function useLessonResources(courseId, lessonId) {
  const endpoint = `/student/courses/${courseId}/lessons/${lessonId}/resources`;
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const resources = [];
        let lastPage = 1;

        for (let page = 1; page <= lastPage; page += 1) {
          const { data } = await api.get(endpoint, {
            params: { page },
            signal: controller.signal,
          });

          resources.push(...data.data);
          lastPage = data.meta?.last_page ?? 1;
        }

        if (!controller.signal.aborted) setResult({ endpoint, resources });
      } catch {
        if (!controller.signal.aborted) setResult({ endpoint, error: true });
      }
    }

    load();
    return () => controller.abort();
  }, [endpoint]);

  return result?.endpoint === endpoint ? result : null;
}

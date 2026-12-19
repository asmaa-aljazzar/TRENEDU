import Skeleton from "../../../components/shared/loading/Skeleton";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { showToast } from "../../../features/ui/uiSlice";

const fileExtension = /\.(pdf|zip|txt|docx?|xlsx?|pptx?|png|jpe?g)$/i;

function getFileUrl(value) {
  try {
    const url = new URL(value);

    if (["http:", "https:"].includes(url.protocol) && fileExtension.test(url.pathname)) {
      return url;
    }
  } catch {
    return null;
  }

  return null;
}

export default function LessonResourceDownload({ resource }) {
  const dispatch = useDispatch();
  const [isDownloading, setIsDownloading] = useState(false);
  const fileUrl = getFileUrl(resource.file_url);

  if (!fileUrl) return null;

  function notify(type, message) {
    dispatch(showToast({ id: crypto.randomUUID(), type, message }));
  }

  async function handleDownload() {
    setIsDownloading(true);

    try {
      const response = await fetch(fileUrl, { credentials: "omit" });
      const contentType = response.headers.get("content-type") ?? "";

      if (!response.ok || contentType.startsWith("text/html")) {
        throw new Error("The URL did not return a file.");
      }

      const file = await response.blob();
      const objectUrl = URL.createObjectURL(file);
      const link = document.createElement("a");

      link.href = objectUrl;
      link.download = decodeURIComponent(fileUrl.pathname.split("/").pop());
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

      notify("success", "Download started.");
    } catch {
      notify("error", "Could not download this file. Try opening the resource.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <button
      className="lesson-resources__download"
      type="button"
      aria-label={`${isDownloading ? "Downloading" : "Download"} ${resource.title || "lesson resource"}`}
      aria-busy={isDownloading}
      onClick={handleDownload}
      disabled={isDownloading}
    >
      {isDownloading ? <Skeleton width="4.5rem" height=".75rem" /> : "Download"}
    </button>
  );
}

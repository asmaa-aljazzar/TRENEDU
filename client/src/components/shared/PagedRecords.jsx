import { useState } from "react";
import { Pagination } from "./ui";

export default function PagedRecords({ items, pageSize = 9, children }) {
  const [selectedPage, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(selectedPage, pageCount);
  const start = (page - 1) * pageSize;

  return <>
    {children(items.slice(start, start + pageSize))}
    <Pagination page={page} pageCount={pageCount} setPage={setPage} />
  </>;
}

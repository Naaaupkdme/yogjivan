// Changes within the group timetable are interactions, not new page views.
// Keep campaign changes measurable and preserve other pages' query behavior.
export function pageViewKey({ pathname, search }: Pick<Location, "pathname" | "search">) {
  if (pathname.replace(/\/+$/, "") !== "/online-yoga-classes") return pathname + search;
  const params = new URLSearchParams(search);
  for (const field of ["city", "plan", "batch"]) params.delete(field);
  params.sort();
  return pathname + (params.size ? "?" + params.toString() : "");
}

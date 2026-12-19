async function request(path = "", body) {
  let response;
  try {
    response = await fetch(
      "/api/items" + path,
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : {},
    );
  } catch {
    throw new Error("Cannot reach Kitdesk. Check the connection and retry.");
  }
  const result = await response.json().catch(() => null);
  if (!result || !response.ok)
    throw new Error(
      result?.error || "Unexpected server response. Please retry.",
    );
  return result;
}
export const listItems = () => request();
export function saveItem(item, fields) {
  if (!item._id) return request("", fields);
  const path = "/" + encodeURIComponent(item._id);
  if (item.loan) return request(path + "/return", { id: item.loan.id });
  return request(path + "/checkout", fields);
}

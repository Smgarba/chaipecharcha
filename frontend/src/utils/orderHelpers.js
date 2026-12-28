/**
 * Shared customer order matching and real-time merge helpers.
 */

export function orderBelongsToUser(order, user) {
  if (!order || !user) return false;
  if (order.userId && order.userId === user.id) return true;
  if (!order.userId) {
    const myPhone = String(user.phone || "").replace(/\D/g, "");
    const ordPhone = String(order.customerPhone || "").replace(/\D/g, "");
    return myPhone.length >= 10 && ordPhone === myPhone;
  }
  return false;
}

export function mergeOrderIntoList(prevList, incomingOrder, query) {
  const q = String(query || "").trim().toUpperCase();
  if (q && !String(incomingOrder.orderNumber || "").toUpperCase().includes(q)) {
    return prevList;
  }
  const incomingTs = new Date(incomingOrder.updatedAt || incomingOrder.createdAt || 0).getTime();
  const idx = prevList.findIndex((o) => o.id === incomingOrder.id);
  if (idx === -1) {
    return [incomingOrder, ...prevList].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  const existing = prevList[idx];
  const existingTs = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
  if (Number.isFinite(incomingTs) && Number.isFinite(existingTs) && incomingTs < existingTs) {
    return prevList;
  }
  const next = prevList.slice();
  next[idx] = incomingOrder;
  return next;
}

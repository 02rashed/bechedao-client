export const bdt = (n) =>
  "৳" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: n % 1 ? 2 : 0 });

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const CONDITION_LABEL = {
  new: "Brand new",
  "like-new": "Like new",
  used: "Used",
  refurbished: "Refurbished",
};

export const STATUS_LABEL = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  sold: "Sold",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  unpaid: "Unpaid",
  paid: "Paid",
  failed: "Failed",
};

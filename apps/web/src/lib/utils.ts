export function formatDate(date: string | Date) {
  return new Date(date).toLocaleString();
}

export function formatCurrency(amount: number) {
  return `₹${amount.toFixed(2)}`; // FR14 examples use ₹ pricing
}

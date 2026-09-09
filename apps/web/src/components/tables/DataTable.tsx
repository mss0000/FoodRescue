// TODO: generic table component (columns config + rows) for NGO dashboards — donation
// queue, inventory list, organisations list, orders list all need this shape.
export function DataTable<T>({ rows, renderRow }: { rows: T[]; renderRow: (row: T) => JSX.Element }) {
  return <table><tbody>{rows.map(renderRow)}</tbody></table>;
}

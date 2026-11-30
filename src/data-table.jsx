export function DataTable({ caption, columns, rows }) {
  return <div className="stem-canvas-table-scroll">
    <table className="stem-canvas-table">
      <caption>{caption}</caption>
      <thead><tr>{columns.map((label, index) => <th key={index} scope="col">{label}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, column) =>
        <td key={column} className={typeof cell === 'number' ? 'is-number' : undefined}>{cell}</td>
      )}</tr>)}</tbody>
    </table>
  </div>;
}

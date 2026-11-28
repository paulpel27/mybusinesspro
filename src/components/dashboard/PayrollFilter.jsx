const CATEGORY_LABELS = { permanent: "Permanent", temporary: "Temporary", flexible: "Flexible" };

export default function PayrollFilter({ value, onChange, departments, categories }) {
  return (
    <label className="flex min-w-0 items-center">
      <span className="sr-only">Filter the payroll chart</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Filter the payroll chart by department or employee category"
        className="neo-input w-full max-w-[220px] cursor-pointer py-2 text-xs font-medium"
      >
        <option value="all">All payroll</option>
        {departments.length ? (
          <optgroup label="Department">
            {departments.map((department) => (
              <option key={department} value={`department:${department}`}>
                {department}
              </option>
            ))}
          </optgroup>
        ) : null}
        {categories.length ? (
          <optgroup label="Employee category">
            {categories.map((category) => (
              <option key={category} value={`category:${category}`}>
                {CATEGORY_LABELS[category] || category}
              </option>
            ))}
          </optgroup>
        ) : null}
      </select>
    </label>
  );
}
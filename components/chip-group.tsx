// Checkbox chips: the native checkbox stays in the form, the label is styled.
export function ChipGroup({ name, title, options, selected }: {
  name: string; title: string; options: readonly { value: string; label: string }[]; selected: string[]
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[0.8rem] font-medium">{title}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input type="checkbox" name={name} value={o.value} defaultChecked={selected.includes(o.value)} className="peer sr-only" />
            <span className="inline-block rounded-full border border-navy/15 px-3 py-1 text-[0.78rem] transition peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-sky">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

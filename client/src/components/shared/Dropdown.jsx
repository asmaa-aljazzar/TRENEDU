import { Children, useContext } from "react";
import { FormDialogPortal } from "./formDialogPortal";
import { Button, FieldError, Label, ListBox, ListBoxItem, Popover, Select, SelectValue } from "react-aria-components";

export default function Dropdown({
  label, children, value, defaultValue, onChange, name, disabled, required, ...accessibility
}) {
  const portalContainer = useContext(FormDialogPortal);
  const options = Children.toArray(children).map(({ props }) => ({
    id: String(props.value),
    label: props.children,
    disabled: props.disabled,
    lang: props.lang,
  }));
  const placeholder = options.find((option) => option.id === "" && option.disabled);
  const items = options.filter((option) => option !== placeholder);
  const selectedKey = (fieldValue) => fieldValue === undefined ? undefined :
    fieldValue === "" && placeholder ? null : String(fieldValue);

  return (
    <Select className="dropdown mb-4 w-full min-w-0" name={name} value={selectedKey(value)}
      defaultValue={selectedKey(defaultValue)} onChange={onChange} isDisabled={disabled}
      isRequired={required} placeholder={placeholder?.label} validationBehavior="native"
      {...accessibility}>
      <Label className="dropdown__label mb-[.35rem] block">{label}</Label>
      <Button className="dropdown__trigger group/trigger flex min-h-11 w-full items-center justify-between gap-[.7rem] rounded-[var(--control-radius)] border border-[var(--line)] bg-[var(--paper)] px-[.8rem] py-[.55rem] text-start font-[inherit] text-[var(--ink)] data-[hovered]:border-[var(--wine)] data-[hovered]:bg-[var(--sand)] data-[pressed]:border-[var(--wine)] data-[pressed]:bg-[var(--sand)] aria-expanded:border-[var(--wine)] aria-expanded:bg-[var(--sand)] data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-[var(--wine)] [[data-invalid]_&]:border-[var(--danger)]">
        <SelectValue className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap data-[placeholder]:text-[var(--muted)]" />
        <span className="h-2 w-2 shrink-0 rotate-45 border-r-2 border-b-2 border-[var(--wine)] group-aria-expanded/trigger:rotate-[225deg]" aria-hidden="true" />
      </Button>
      <FieldError className="mt-[.35rem] block text-[.85rem] text-[var(--danger)]" />
      <Popover className="dropdown__popover z-10 box-border w-[var(--trigger-width)] max-w-[calc(100vw-1rem)] overflow-auto rounded-[var(--panel-radius)] border border-[var(--line)] bg-[var(--paper)] p-[.3rem] text-[var(--ink)] shadow-[var(--raised-shadow)]" placement="bottom start" offset={6} UNSTABLE_portalContainer={portalContainer}>
        <ListBox className="outline-none" items={items}>
          {(option) => <ListBoxItem id={option.id} textValue={Array.isArray(option.label) ? option.label.join("") : String(option.label)}
            isDisabled={option.disabled} className="group/option flex min-h-10 cursor-pointer items-center justify-between gap-[.7rem] rounded-[var(--control-radius)] px-[.65rem] py-2 break-words data-[hovered]:bg-[var(--sand)] data-[focused]:bg-[var(--sand)] data-[selected]:bg-[var(--selected)] data-[selected]:font-semibold data-[selected]:text-[var(--wine-dark)] data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-[-2px] data-[focus-visible]:outline-[var(--wine)] data-[disabled]:cursor-default data-[disabled]:opacity-50">
            <span lang={option.lang}>{option.label}</span>
            <span className="invisible me-[.2rem] h-[.7rem] w-2 shrink-0 rotate-45 border-r-2 border-b-2 border-[var(--wine)] group-data-[selected]/option:visible" aria-hidden="true" />
          </ListBoxItem>}
        </ListBox>
      </Popover>
    </Select>
  );
}

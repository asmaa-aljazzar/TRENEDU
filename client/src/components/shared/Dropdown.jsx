import { Children, useContext } from "react";
import { FormDialogPortal } from "./formDialogPortal";
import { Button, FieldError, Label, ListBox, ListBoxItem, Popover, Select, SelectValue } from "react-aria-components";
import "./Dropdown.css";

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
    <Select className="dropdown" name={name} value={selectedKey(value)}
      defaultValue={selectedKey(defaultValue)} onChange={onChange} isDisabled={disabled}
      isRequired={required} placeholder={placeholder?.label} validationBehavior="native"
      {...accessibility}>
      <Label className="dropdown__label">{label}</Label>
      <Button className="dropdown__trigger">
        <SelectValue className="dropdown__value" />
        <span className="dropdown__chevron" aria-hidden="true" />
      </Button>
      <FieldError className="dropdown__error" />
      <Popover className="dropdown__popover" placement="bottom start" offset={6} UNSTABLE_portalContainer={portalContainer}>
        <ListBox className="dropdown__options" items={items}>
          {(option) => <ListBoxItem id={option.id} textValue={Array.isArray(option.label) ? option.label.join("") : String(option.label)}
            isDisabled={option.disabled} className="dropdown__option">
            <span lang={option.lang}>{option.label}</span>
            <span className="dropdown__check" aria-hidden="true" />
          </ListBoxItem>}
        </ListBox>
      </Popover>
    </Select>
  );
}

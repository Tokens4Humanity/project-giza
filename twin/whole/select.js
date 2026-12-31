// SPDX-License-Identifier: Apache-2.0
// An editable combobox. Text filters choices but only a selection changes the model.
export function Select(root, label, options, initial, change) {
  const box = document.createElement("input"), list = document.createElement("div");
  let value = initial, active = -1;
  box.type = "text";
  box.autocomplete = "off";
  box.setAttribute("role", "combobox");
  box.setAttribute("aria-label", label);
  box.setAttribute("aria-autocomplete", "list");
  list.id = root.id + "-choices";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", label);
  box.setAttribute("aria-controls", list.id);
  root.append(box, list);
  function close() {
    list.hidden = true;
    box.setAttribute("aria-expanded", "false");
    box.removeAttribute("aria-activedescendant");
    box.value = options[value];
  }
  function mark(index) {
    const rows = [...list.querySelectorAll('[role="option"]')];
    active = rows.length ? (index + rows.length) % rows.length : -1;
    rows.forEach((row, i) => row.setAttribute("aria-selected", i === active));
    if (active < 0) return box.removeAttribute("aria-activedescendant");
    box.setAttribute("aria-activedescendant", rows[active].id);
    rows[active].scrollIntoView({ block: "nearest" });
  }
  function commit(key) {
    value = key;
    close();
    change(key);
  }
  function open(filter = "") {
    list.replaceChildren();
    list.hidden = false;
    box.setAttribute("aria-expanded", "true");
    const keys = Object.keys(options).filter(k => options[k].toLowerCase().includes(filter.trim().toLowerCase()));
    keys.forEach((k, i) => {
      const row = document.createElement("div");
      row.id = list.id + "-" + i;
      row.setAttribute("role", "option");
      row.textContent = options[k];
      row.onmousedown = e => e.preventDefault();
      row.onclick = () => commit(k);
      list.append(row);
    });
    if (!keys.length) list.textContent = "No matches";
    mark(Math.max(0, keys.indexOf(value)));
  }
  box.onfocus = () => box.select();
  box.onclick = () => { if (list.hidden) { open(); box.select(); } };
  box.oninput = () => open(box.value);
  box.onblur = close;
  box.onkeydown = e => {
    if (e.key === "Escape") { close(); box.select(); return; }
    if (!["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) return;
    e.preventDefault();
    if (list.hidden) { open(); box.select(); return; }
    if (e.key === "Enter") list.children[active]?.click();
    else mark(active + (e.key === "ArrowDown" ? 1 : -1));
  };
  close();
  return { get value() { return value; }, set value(k) { value = k; close(); } };
}

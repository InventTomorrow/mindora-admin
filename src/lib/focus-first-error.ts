/** Moves focus to the first field with a problem. Pass as a form's `onSubmitInvalid`. */
export function focusFirstError() {
  // The fields are marked invalid on the next render
  requestAnimationFrame(() => {
    // A form in a dialog can sit on top of another form that has errors of its own
    const form = [...document.querySelectorAll('[role="dialog"] form')].at(-1) ?? document;
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}

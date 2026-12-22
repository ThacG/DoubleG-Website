import React, { useState, useId } from "react";

// Keep browser validity constraints, but present the first issue in the form.
export function InlineForm({
  onSubmit,
  children,
  ...props
}: React.ComponentProps<"form">) {
  const [issue, setIssue] = useState("");
  const id = useId();
  return (
    <form
      {...props}
      noValidate
      aria-describedby={issue ? id : undefined}
      onInput={() => setIssue("")}
      onSubmit={(event) => {
        event.preventDefault();
        for (const el of Array.from(event.currentTarget.elements)) {
          if (
            !(
              el instanceof HTMLInputElement ||
              el instanceof HTMLTextAreaElement ||
              el instanceof HTMLSelectElement
            ) ||
            !el.willValidate
          )
            continue;
          const value = el.value.trim();
          let message = "";
          if (el.validity.badInput) message = "Enter a valid number.";
          else if (el.required && !value)
            message =
              el instanceof HTMLSelectElement
                ? "Choose an option."
                : "Fill in this field before submitting.";
          else if (
            el instanceof HTMLInputElement &&
            el.validity.patternMismatch
          )
            message =
              el.name === "tag"
                ? "Enter a 10-character employee tag using 0–9 and a–f."
                : "Enter a Discord user ID with 15 to 20 digits.";
          else if (
            !(el instanceof HTMLSelectElement) &&
            value.length < el.minLength &&
            value
          )
            message = "Enter at least " + el.minLength + " characters.";
          else if (!el.validity.valid) message = el.validationMessage;
          if (message) {
            setIssue(message);
            if (el instanceof HTMLSelectElement)
              (el.previousElementSibling as HTMLElement)?.focus();
            else el.focus();
            return;
          }
        }
        setIssue("");
        onSubmit?.(event);
      }}
    >
      {children}
      {issue && (
        <div id={id} className="form-error" role="alert">
          {issue}
        </div>
      )}
    </form>
  );
}

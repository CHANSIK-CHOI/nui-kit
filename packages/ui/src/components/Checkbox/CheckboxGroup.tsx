"use client";

import cn from "classnames";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { px } from "../../internal/prefix.js";
import { getMergedAriaIds, useFieldContext } from "../Field/Field.context.js";
import CheckboxGroupContext from "./CheckboxGroup.context.js";

const block = px("checkbox-group");

export type CheckboxGroupProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "role"
> & {
  children: ReactNode;
  /** 하위 항목들이 공유할 input name */
  name?: string;
  direction?: "row" | "column";
  disabled?: boolean;
  readOnly?: boolean;
  isError?: boolean;
};

const CheckboxGroup = forwardRef<HTMLDivElement, CheckboxGroupProps>(
  (
    {
      children,
      className,
      name,
      direction = "column",
      disabled,
      readOnly,
      isError,
      "aria-describedby": ariaDescribedBy,
      "aria-labelledby": ariaLabelledBy,
      ...rest
    },
    ref,
  ) => {
    const {
      labelId: fieldLabelId,
      describedByIds: fieldDescribedByIds,
      isError: isFieldError,
    } = useFieldContext();
    const resolvedIsError = isFieldError || Boolean(isError);
    const resolvedAriaLabelledBy = getMergedAriaIds(
      ariaLabelledBy,
      fieldLabelId ?? undefined,
    );
    const resolvedAriaDescribedBy = getMergedAriaIds(
      ariaDescribedBy,
      ...fieldDescribedByIds,
    );

    return (
      <CheckboxGroupContext.Provider
        value={{ name, disabled, readOnly, isError: resolvedIsError }}
      >
        <div
          {...rest}
          ref={ref}
          role="group"
          aria-labelledby={resolvedAriaLabelledBy}
          aria-describedby={resolvedAriaDescribedBy}
          className={cn(block, `${block}--${direction}`, className)}
        >
          {children}
        </div>
      </CheckboxGroupContext.Provider>
    );
  },
);

CheckboxGroup.displayName = "CheckboxGroup";

export default CheckboxGroup;

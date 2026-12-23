"use client";

import * as React from "react";
import { Controller, useFormContext, type FieldPath, type FieldValues } from "react-hook-form";
import { AlertCircle } from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required ? <span className="ml-0.5 text-red-500">*</span> : null}
      </Label>
      {children}
      {error ? (
        <p className="flex items-center gap-1 text-xs font-medium text-red-600">
          <AlertCircle className="size-3.5" />
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

type FieldProps<T extends FieldValues> = {
  name: FieldPath<T>;
  label: string;
  required?: boolean;
  hint?: string;
  className?: string;
};

export function TextField<T extends FieldValues>({
  name,
  label,
  required,
  hint,
  className,
  ...inputProps
}: FieldProps<T> &
  Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "value" | "onChange" | "onBlur" | "id">) {
  const { control, formState } = useFormContext<T>();
  const error = formState.errors[name]?.message;

  return (
    <FormField
      label={label}
      htmlFor={name}
      error={typeof error === "string" ? error : undefined}
      hint={hint}
      required={required}
      className={className}
    >
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <Input
            id={name}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            name={field.name}
            {...inputProps}
          />
        )}
      />
    </FormField>
  );
}

export function TextareaField<T extends FieldValues>({
  name,
  label,
  required,
  hint,
  className,
  ...textareaProps
}: FieldProps<T> &
  Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "name" | "value" | "onChange" | "onBlur" | "id">) {
  const { control, formState } = useFormContext<T>();
  const error = formState.errors[name]?.message;

  return (
    <FormField
      label={label}
      htmlFor={name}
      error={typeof error === "string" ? error : undefined}
      hint={hint}
      required={required}
      className={className}
    >
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <Textarea
            id={name}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            name={field.name}
            {...textareaProps}
          />
        )}
      />
    </FormField>
  );
}

export function SelectField<T extends FieldValues>({
  name,
  label,
  options,
  required,
  hint,
  className,
  placeholder = "Select an option",
}: FieldProps<T> & {
  options: { value: string; label: string; disabled?: boolean }[];
  placeholder?: string;
}) {
  const { control, formState } = useFormContext<T>();
  const error = formState.errors[name]?.message;

  return (
    <FormField
      label={label}
      htmlFor={name}
      error={typeof error === "string" ? error : undefined}
      hint={hint}
      required={required}
      className={className}
    >
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <Select
            id={name}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            name={field.name}
          >
            <option value="">{placeholder}</option>
            {options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </Select>
        )}
      />
    </FormField>
  );
}

export function FormErrorSummary({
  errors,
}: {
  errors: Record<string, { message?: string } | undefined>;
}) {
  const messages = Object.entries(errors)
    .map(([field, error]) => (error?.message ? `${field}: ${error.message}` : null))
    .filter((value): value is string => Boolean(value));

  if (messages.length === 0) return null;

  return (
    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <p className="font-semibold">Please correct the following:</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  );
}

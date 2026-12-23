"use client";

import * as React from "react";
import { toast as sonnerToast, Toaster as SonnerToaster } from "sonner";
import { ApiRequestError } from "@/lib/api-client";

export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      richColors
      closeButton
      toastOptions={{ duration: 4000 }}
    />
  );
}

/**
 * Runs an async action and surfaces a consistent toast on success/failure.
 */
export async function runAction<T>(
  action: () => Promise<T>,
  options: { success?: string; failure?: string; onSuccess?: (result: T) => void } = {},
): Promise<T | undefined> {
  try {
    const result = await action();
    if (options.success) sonnerToast.success(options.success);
    options.onSuccess?.(result);
    return result;
  } catch (error) {
    const message =
      error instanceof ApiRequestError
        ? error.message
        : options.failure ?? "Something went wrong. Please try again.";
    sonnerToast.error(message);
    return undefined;
  }
}

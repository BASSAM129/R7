"use client";

import { useFormStatus } from "react-dom";
import Button from "@/components/ui/Button";

export default function SubmitButton({
  children,
  pendingText,
  ...props
}: React.ComponentProps<typeof Button> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button disabled={pending || props.disabled} {...props}>
      {pending ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/40 border-t-black" />
          {pendingText ?? "جاري التنفيذ…"}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

"use client";

import { useState, useTransition } from "react";
import { setProductLive, type ProductActionResult } from "@/lib/actions/products";
import type { ContentStatus } from "@/lib/types";
import { ActionMessage } from "./action-message";
import { OnOffSwitch } from "./on-off-switch";

/**
 * On/Off switch in the products list: On = on the website (published),
 * Off = hidden. Only a problem gets a message; the switch itself shows success.
 */
export function ProductLiveSwitch({ id, name, status }: { id: string; name: string; status: ContentStatus }) {
  const [on, setOn] = useState(status === "published");
  const [problem, setProblem] = useState<ProductActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !on;
    setProblem(null);
    startTransition(async () => {
      const r = await setProductLive({ id, live: next });
      if (r.ok) setOn(next);
      else setProblem(r);
    });
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <OnOffSwitch
        on={on}
        label={`Show ${name} on the website`}
        busy={pending}
        disabled={pending}
        onToggle={toggle}
        offTitle={status === "draft" && !on ? "Not on the website. Switch on to publish it." : "Hidden from the website"}
      />
      {problem && (
        <div className="max-w-56">
          <ActionMessage tone="error">{problem.message}</ActionMessage>
        </div>
      )}
    </div>
  );
}

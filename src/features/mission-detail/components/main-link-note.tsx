"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Tables } from "@/lib/types/supabase";

interface MainLinkNoteProps {
  mainLink: Pick<Tables<"mission_main_links">, "note_label" | "note_value">;
}

/**
 * メインリンクのボタン下に表示する補足メモ（例: 録画の視聴パスワード）
 * 値はコピーボタンでクリップボードにコピーできる
 */
export function MainLinkNote({ mainLink }: MainLinkNoteProps) {
  const [copied, setCopied] = useState(false);
  const { note_label: label, note_value: value } = mainLink;

  if (!value) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-gray-700">
      <span>
        {label && <span>{label}: </span>}
        <code className="select-all rounded bg-gray-100 px-2 py-1 font-mono">
          {value}
        </code>
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopy}
        aria-label={`${label ?? "値"}をコピー`}
      >
        {copied ? (
          <Check className="mr-1 h-4 w-4" />
        ) : (
          <Copy className="mr-1 h-4 w-4" />
        )}
        {copied ? "コピーしました" : "コピー"}
      </Button>
    </div>
  );
}

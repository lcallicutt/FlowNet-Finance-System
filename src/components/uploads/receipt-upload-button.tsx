"use client";

import * as React from "react";
import { UploadButton } from "@/lib/uploadthing";

export function ReceiptUploadButton({
  onUploaded,
}: {
  onUploaded: (url: string) => void;
}) {
  const [error, setError] = React.useState<string | null>(null);

  return (
    <div className="flex flex-col gap-1">
      <UploadButton
        endpoint="receiptUploader"
        onClientUploadComplete={(res) => {
          const url = res?.[0]?.ufsUrl;
          if (url) onUploaded(url);
        }}
        onUploadError={(e) => setError(e.message)}
        appearance={{
          button:
            "ut-ready:bg-primary ut-uploading:bg-primary/70 bg-primary text-primary-foreground text-sm h-9 px-4 rounded-md",
          allowedContent: "text-xs text-muted-foreground",
        }}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

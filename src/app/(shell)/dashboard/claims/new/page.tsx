"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "~/convex/_generated/api";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { extension } from "mime-types";
import { toast } from "sonner";
import { Id } from "~/convex/_generated/dataModel";

export default function NewClaimPage() {
  const createClaim = useMutation(api.claims.createClaim);
  const generateUploadUrl = useMutation(api.documents.generateUploadUrl);
  const saveDocuments = useMutation(api.documents.saveDocuments);
  const supportedFileTypes = useQuery(api.documents.getSupportedFileTypes);
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  type UploadedFile = {
    file: File;
    storageId?: Id<"_storage">;
    uploading: boolean;
    uploadProgress: number;
  };

  const [uploadedFiles, setUploadedFiles] = useState<Array<UploadedFile>>([]);

  const onSelectFiles = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(ev.target.files || []);

    const invalid = supportedFileTypes
      ? files.filter((f) => !supportedFileTypes.includes(f.type))
      : [];
    if (invalid.length > 0) {
      toast.error(
        `Unsupported file types: ${invalid.map((f) => f.name).join(", ")}`,
      );
      return;
    }

    const startIndex = uploadedFiles.length;
    const additions: UploadedFile[] = files.map((file) => ({
      file,
      uploading: true,
      uploadProgress: 0,
    }));
    setUploadedFiles((prev) => [...prev, ...additions]);

    await Promise.all(
      additions.map((item, i) => uploadFile(item.file, startIndex + i)),
    );
  };

  async function uploadFile(file: File, index: number) {
    try {
      const uploadUrl = await generateUploadUrl({});
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!res.ok) throw new Error("Upload failed");
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
      setUploadedFiles((prev) =>
        prev.map((f, i) =>
          i === index
            ? { ...f, storageId, uploading: false, uploadProgress: 100 }
            : f,
        ),
      );
    } catch (e) {
      setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
      toast.error(e instanceof Error ? e.message : "Upload failed");
    }
  }

  function removeFile(index: number) {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function getDocumentFormat(file: File): string {
    const fromMime = extension(file.type);
    if (fromMime) return String(fromMime);
    const dot = file.name.lastIndexOf(".");
    return dot >= 0 ? file.name.slice(dot + 1).toLowerCase() : "";
  }

  const canSubmit =
    !!title.trim() &&
    description.trim().length >= 50 &&
    uploadedFiles.some((f) => !!f.storageId) &&
    !uploadedFiles.some((f) => f.uploading) &&
    !isSubmitting;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Create a new claim</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!canSubmit) return;
              setIsSubmitting(true);
              try {
                const claimId = await createClaim({
                  title: title.trim(),
                  description: description.trim(),
                });
                const successful = uploadedFiles.filter(
                  (f) => f.storageId && !f.uploading,
                );
                await saveDocuments({
                  documents: successful.map((f) => ({
                    claimId,
                    fileName: f.file.name,
                    fileType: "claim" as const,
                    storageId: f.storageId!,
                    documentFormat: getDocumentFormat(f.file),
                    fileSize: f.file.size,
                    contentType: f.file.type,
                  })),
                });
                toast.success("Claim created with documents");
                router.push(`/dashboard/claims/${claimId}`);
              } catch (err) {
                toast.error(
                  err instanceof Error ? err.message : "Failed to create claim",
                );
              } finally {
                setIsSubmitting(false);
              }
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={8}
              />
              <p className="text-muted-foreground text-xs">
                Enter at least 50 characters. Include key details to help
                analysis.
              </p>
            </div>
            <div className="space-y-3">
              <Label>Supporting documents</Label>
              <div
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="text-center">
                  <p className="font-medium">Click to upload documents</p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Supported: PDF, Word, Excel, Images
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    At least one document is required
                  </p>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                accept={supportedFileTypes?.join(",")}
                onChange={(e) => void onSelectFiles(e)}
              />

              {uploadedFiles.length > 0 && (
                <div className="max-h-48 space-y-2 overflow-y-auto">
                  {uploadedFiles.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">
                          {f.file.name}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {Math.round(f.file.size / 1024)} KB
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {f.uploading ? (
                          <span className="text-muted-foreground text-xs">
                            Uploading...
                          </span>
                        ) : f.storageId ? (
                          <span className="text-xs text-green-600">
                            Uploaded
                          </span>
                        ) : (
                          <span className="text-xs text-red-600">Failed</span>
                        )}
                        <Button
                          type="button"
                          variant="link"
                          onClick={() => removeFile(i)}
                          disabled={f.uploading}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button disabled={!canSubmit} type="submit" className="w-full">
              {isSubmitting ? "Creating..." : "Create claim"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

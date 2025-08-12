"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Preloaded, useMutation, usePreloadedQuery } from "convex/react";
import React, { useState } from "react";
import { toast } from "sonner";
import { api } from "~/convex/_generated/api";

export default function PoliciesClient({
  listPreloaded,
  statsPreloaded,
  supportedTypesPreloaded,
}: {
  listPreloaded: Preloaded<typeof api.documents.getPolicyDocuments>;
  statsPreloaded: Preloaded<typeof api.documents.getPolicyProcessingStats>;
  supportedTypesPreloaded: Preloaded<
    typeof api.documents.getSupportedFileTypes
  >;
}) {
  const list = usePreloadedQuery(listPreloaded);
  const stats = usePreloadedQuery(statsPreloaded);
  const generateUploadUrl = useMutation(api.documents.generatePolicyUploadUrl);
  const savePolicyDocuments = useMutation(api.documents.savePolicyDocuments);
  const deletePolicyDocument = useMutation(api.documents.deletePolicyDocument);
  const [uploading, setUploading] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const supported = usePreloadedQuery(supportedTypesPreloaded);
  const accept = supported?.join(",");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Policies</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Kpi title="Total" value={stats.totalDocuments} />
        <Kpi title="Processed" value={stats.processedDocuments} />
        <Kpi title="Pending" value={stats.pendingDocuments} />
        <Kpi title="Total chunks" value={stats.totalChunks} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload policy for a user</CardTitle>
        </CardHeader>
        <CardContent>
          <UploadCard
            userEmail={userEmail}
            setUserEmail={setUserEmail}
            accept={accept}
            uploading={uploading}
            onUpload={async (file) => {
              setUploading(true);
              try {
                const uploadUrl = await generateUploadUrl({});
                const res = await fetch(uploadUrl, {
                  method: "POST",
                  headers: { "Content-Type": file.type },
                  body: file,
                });
                const json = await res.json();
                await savePolicyDocuments({
                  userEmail,
                  documents: [
                    {
                      fileName: file.name,
                      storageId: json.storageId,
                      documentFormat: (
                        file.name.split(".").pop() || ""
                      ).toLowerCase(),
                      fileSize: file.size,
                      contentType: file.type,
                    },
                  ],
                });
                toast.success("Policy uploaded for user");
              } catch (e) {
                const message =
                  e instanceof Error ? e.message : "Failed to upload policy";
                toast.error(message);
              } finally {
                setUploading(false);
                setUserEmail("");
              }
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All policy documents</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((doc) => (
                <TableRow key={doc._id}>
                  <TableCell className="font-medium">{doc.fileName}</TableCell>
                  <TableCell>{doc.userEmail}</TableCell>
                  <TableCell>
                    {new Date(doc.uploadedAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={async () => {
                        try {
                          await deletePolicyDocument({ documentId: doc._id });
                          toast.success("Policy deleted");
                        } catch (e) {
                          const message =
                            e instanceof Error
                              ? e.message
                              : "Failed to delete policy";
                          toast.error(message);
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function UploadCard({
  userEmail,
  setUserEmail,
  accept,
  uploading,
  onUpload,
}: {
  userEmail: string;
  setUserEmail: (v: string) => void;
  accept?: string;
  uploading: boolean;
  onUpload: (file: File) => Promise<void>;
}) {
  const [fileName, setFileName] = useState<string>("");
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const disabled = !userEmail.trim() || uploading;
  return (
    <div className="flex w-full flex-col gap-3 md:flex-row md:items-center">
      <Input
        placeholder="user@example.com"
        value={userEmail}
        onChange={(e) => setUserEmail(e.target.value)}
        className="md:w-80"
      />
      <div className="flex flex-1 items-center gap-2">
        <Input
          readOnly
          value={fileName}
          placeholder="Choose a file..."
          onClick={() => {
            if (!disabled) fileInputRef.current?.click();
          }}
          className="cursor-pointer"
        />
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => {
            if (!disabled) fileInputRef.current?.click();
          }}
        >
          Browse
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          disabled={disabled}
          className="hidden"
          onChange={async (e) => {
            if (disabled) return;
            const f = e.currentTarget.files?.[0];
            if (f) {
              setFileName(f.name);
              await onUpload(f);
              if (fileInputRef.current) {
                fileInputRef.current.value = "";
              }
            }
          }}
        />
      </div>
      <div className="text-muted-foreground text-xs">
        {disabled && !uploading
          ? "Enter a user email first"
          : uploading
            ? "Uploading..."
            : "Select a file and it will upload immediately"}
      </div>
    </div>
  );
}

function Kpi({ title, value }: { title: string; value: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  );
}


import { createFileRoute } from "@tanstack/react-router";
import { handleDocumentExtractionRequest } from "@/lib/document-extraction-proxy";

export const Route = createFileRoute("/api/document-extraction")({
  server: {
    handlers: {
      POST: ({ request }) => handleDocumentExtractionRequest(request),
    },
  },
});

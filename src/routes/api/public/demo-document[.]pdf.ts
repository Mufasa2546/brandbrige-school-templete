import { createFileRoute } from "@tanstack/react-router";

const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>endobj
4 0 obj<</Length 96>>stream
BT /F1 20 Tf 72 720 Td (Brandbridge School Document) Tj 0 -32 Td /F1 12 Tf (Demo PDF content is available.) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000224 00000 n 
0000000371 00000 n 
trailer<</Size 6/Root 1 0 R>>
startxref
441
%%EOF`;

export const Route = createFileRoute("/api/public/demo-document.pdf")({
  server: {
    handlers: {
      GET: async () => new Response(PDF, {
        headers: {
          "content-type": "application/pdf",
          "content-length": String(PDF.length),
          "cache-control": "public, max-age=31536000, immutable",
        },
      }),
      HEAD: async () => new Response(null, {
        headers: {
          "content-type": "application/pdf",
          "content-length": String(PDF.length),
          "cache-control": "public, max-age=31536000, immutable",
        },
      }),
    },
  },
});
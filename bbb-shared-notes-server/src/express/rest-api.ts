import { RequestHandler, Response } from "express";
import hocuspocus from "../hocuspocus";
import { isValidDocumentName } from "../hocuspocus/utils";
import * as Y from "yjs";
import { Logger } from "../common/logger";
import { exportDocumentToHtml } from "./handlers/exportDocumentToHtml";
import { exportDocumentToMarkdown } from "./handlers/exportDocumentToMarkdown";
import { exportHtmlToPdf } from "./handlers/exportDocumentToPdf";
import { exportDocumentToJson } from "./handlers/exportDocumentToJson";
import { exportDocumentToYjs } from "./handlers/exportDocumentToYjs";

interface DocumentApi {
  get: RequestHandler;
  export: RequestHandler;
}

const logger = new Logger('express-rest-api');

const sendExportError = (
  response: Response,
  status: number,
  message: string,
): Response => {
  return response.status(status).type('text/plain').send(
    `Export failed: ${message}. Please contact the server administrator.`
  );
};

const getExportFilename = (extension: string): string => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
  return `document_${date}.${extension}`;
};

const IGNORED_HTML_TAGS = new Set(['style', 'script', 'title']);

const HTML_ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&lt;': '<',
  '&gt;': '>',
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
};

const findIgnoredTagEnd = (html: string, lowerHtml: string, start: number): number | null => {
  const tagEnd = html.indexOf('>', start);
  if (tagEnd === -1) {
    return html.length;
  }
  const tagName = lowerHtml.slice(start + 1, tagEnd).trim().split(/[\s/>]/, 1)[0];
  if (!IGNORED_HTML_TAGS.has(tagName)) {
    return null;
  }
  const closeStart = lowerHtml.indexOf(`</${tagName}`, tagEnd + 1);
  if (closeStart === -1) {
    return html.length;
  }
  const closeEnd = html.indexOf('>', closeStart);
  return closeEnd === -1 ? html.length : closeEnd + 1;
};

const stripIgnoredHtmlElements = (html: string): string => {
  const lowerHtml = html.toLowerCase();
  let result = '';
  let i = 0;

  while (i < html.length) {
    const nextIndex = html[i] === '<' ? findIgnoredTagEnd(html, lowerHtml, i) : null;
    if (nextIndex !== null) {
      i = nextIndex;
      continue;
    }
    result += html[i];
    i += 1;
  }

  return result;
};

const htmlToPlainText = (html: string): string => {
  return stripIgnoredHtmlElements(html)
    .replaceAll(/<br\s*\/?>/gi, '\n')
    .replaceAll(/<\/?(p|div|h[1-6]|li|tr)[^>]*>/gi, '\n')
    .replaceAll('</ul>', '\n')
    .replaceAll('</ol>', '\n')
    .replaceAll(/<(?=([^>]+))\1>/g, '')
    .replaceAll(/&(?:nbsp|lt|gt|amp|quot|#39);/g, (entity) => HTML_ENTITIES[entity] ?? entity)
    .replaceAll(/\n\s*\n\s*\n/g, '\n\n')
    .trim();
};

const documentApi: DocumentApi = {
  get: async (request, response) => {
    const documentName = Array.isArray(request.params.documentName)
      ? request.params.documentName[0]
      : request.params.documentName;

    if (!isValidDocumentName(documentName)) {
      return response.status(400).json({
        success: false,
        error: 'Invalid document name',
      });
    }

    try {
      const connection = await hocuspocus.openDirectConnection(documentName);
      const doc = connection.document;

      if (!doc) {
        await connection.disconnect();
        return response.status(404).json({
          success: false,
          error: 'Document not found'
        });
      }

      const fragment = doc.getXmlFragment("doc");

      // Extract text content recursively from XML elements
      const extractText = (element: Y.XmlElement | Y.XmlFragment): string => {
        let text = '';
        for (let i = 0; i < element.length; i++) {
          const child = element.get(i);
          if (child instanceof Y.XmlText) {
            text += child.toString();
          } else if (child instanceof Y.XmlElement) {
            text += extractText(child);
          }
        }
        return text;
      };

      const content = extractText(fragment);

      await connection.disconnect();

      logger.info('Document retrieved successfully', { documentName });
      response.status(200).json({
        success: true,
        documentName,
        content,
        isEmpty: fragment.length === 0
      });
    } catch (error) {
      logger.error('Error retrieving document', { error, documentName });
      response.status(500).json({
        success: false,
        error: 'Failed to retrieve document',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },
  export: async (request, response) => {
    const documentName = Array.isArray(request.params.documentName)
      ? request.params.documentName[0]
      : request.params.documentName;
    const format = Array.isArray(request.params.format)
      ? request.params.format[0]
      : request.params.format;

    if (!isValidDocumentName(documentName)) {
      return sendExportError(response, 400, 'Invalid document name');
    }

    try {
      switch (format) {
        case 'html': {
          const fullHtml = await exportDocumentToHtml(documentName);
          logger.info('HTML exported successfully', { documentName });

          // Set response headers
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.setHeader('Content-Disposition', `attachment; filename="${getExportFilename('html')}"`);

          // Send HTML
          response.send(fullHtml);
          break;
        }
        case 'pdf': {
          const fullHtmlToBeConvertedToHtml = await exportDocumentToHtml(documentName);
          const pdfBuffer = await exportHtmlToPdf(fullHtmlToBeConvertedToHtml, {
            format: 'A4',
            printBackground: true,
            margin: {
              top: '20mm',
              right: '20mm',
              bottom: '20mm',
              left: '20mm'
            }
          });

          // Set response headers
          response.setHeader('Content-Type', 'application/pdf');
          response.setHeader('Content-Disposition', `attachment; filename="${getExportFilename('pdf')}"`);
          response.setHeader('Content-Length', pdfBuffer.length);

          logger.info('PDF generated successfully', { documentName });

          // Send PDF
          response.send(pdfBuffer);
          break;
        }
        case 'txt': {
          const fullHtmlToBeConvertedToPlainText = await exportDocumentToHtml(documentName);
          // Strip HTML tags to get plain text (emojis are preserved as Unicode characters)
          const plainText = htmlToPlainText(fullHtmlToBeConvertedToPlainText);

          // Set response headers
          response.setHeader('Content-Type', 'text/plain; charset=utf-8');
          response.setHeader('Content-Disposition', `attachment; filename="${getExportFilename('txt')}"`);

          logger.info('TXT exported successfully', { documentName });

          // Send plain text
          response.send(plainText);
          break;
        }
        case 'json': {
          const jsonContent = await exportDocumentToJson(documentName);

          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          response.setHeader('Content-Disposition', `attachment; filename="${getExportFilename('json')}"`);

          logger.info('JSON exported successfully', { documentName });

          response.send(jsonContent);
          break;
        }
        case 'yjs': {
          const yjsContent = await exportDocumentToYjs(documentName);

          response.setHeader('Content-Type', 'text/plain; charset=utf-8');
          response.setHeader('Content-Disposition', `attachment; filename="${getExportFilename('yjs')}"`);

          logger.info('YJS exported successfully', { documentName });

          response.send(yjsContent);
          break;
        }
        case 'md': {
          const markdownContent = await exportDocumentToMarkdown(documentName);

          response.setHeader('Content-Type', 'text/plain; charset=utf-8');
          response.setHeader('Content-Disposition', `attachment; filename="${getExportFilename('md')}"`);

          logger.info('Markdown exported successfully', { documentName });

          // Send plain text
          response.send(markdownContent);
          break;
        }
        default:
          logger.error(
            `Export requested for [${documentName}] with format [${format}] not supported`
          );
          return sendExportError(response, 400, `Requested format ${format} not supported`);
      }
    } catch (error) {
      if (error && typeof error === 'object' && 'message' in error) {
        if (error.message  === 'document_not_found') {
          return sendExportError(response, 404, 'Document not found');
        } else {
          logger.error('Error exporting document', { error: error.message, documentName });
          return sendExportError(response, 500, 'Failed to export document');
        }
      }
      logger.error('Error exporting document', { error, documentName });
      return sendExportError(response, 500, 'Failed to export document');
    }
  },
}


export { documentApi };

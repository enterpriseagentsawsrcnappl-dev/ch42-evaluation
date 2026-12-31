// Turns the API's OpenAPI document into a flat list of operations for the API reference page.

export const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

export interface ApiOperation {
  method: string;
  path: string;
  summary: string;
  tags: string[];
  requestModel: string | null;
  responseModel: string | null;
  statuses: string[];
}

interface SchemaRef {
  $ref?: string;
  items?: SchemaRef;
  anyOf?: SchemaRef[];
  allOf?: SchemaRef[];
}

interface Operation {
  summary?: string;
  tags?: string[];
  requestBody?: { content?: Record<string, { schema?: SchemaRef }> };
  responses?: Record<string, { content?: Record<string, { schema?: SchemaRef }> }>;
}

export interface OpenApiDoc {
  paths?: Record<string, Record<string, Operation | unknown>>;
  info?: { title?: string; version?: string; description?: string };
}

/** The schema name behind a $ref, or the array's item name, or null for inline types. */
export function modelName(schema: SchemaRef | undefined): string | null {
  if (!schema) return null;
  if (schema.$ref) return schema.$ref.split('/').pop() ?? null;
  if (schema.items) return `${modelName(schema.items) ?? 'object'}[]`;
  return null;
}

function jsonSchema(content: Record<string, { schema?: SchemaRef }> | undefined): SchemaRef | undefined {
  return content?.['application/json']?.schema;
}

/** Every operation in the document, in path order, methods in HTTP_METHODS order. */
export function listOperations(doc: OpenApiDoc): ApiOperation[] {
  const out: ApiOperation[] = [];
  for (const [path, item] of Object.entries(doc.paths ?? {})) {
    for (const method of HTTP_METHODS) {
      const op = item[method] as Operation | undefined;
      if (!op) continue;
      const statuses = Object.keys(op.responses ?? {});
      const okResponse = statuses.find((s) => s.startsWith('2')) ?? statuses[0];
      out.push({
        method: method.toUpperCase(),
        path,
        summary: op.summary ?? '',
        tags: op.tags ?? [],
        requestModel: modelName(jsonSchema(op.requestBody?.content)),
        responseModel: okResponse ? modelName(jsonSchema(op.responses?.[okResponse]?.content)) : null,
        statuses,
      });
    }
  }
  return out;
}

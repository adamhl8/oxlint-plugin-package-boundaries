import type { Context } from "@oxlint/plugins"
import { defineRule } from "@oxlint/plugins"

import { visitImports } from "#imports.ts"
import { isIndexModule, toModulePath } from "#layout.ts"
import { readLintedModule } from "#settings.ts"

/** The rule's options, which a project sets in an override for the files that may import the listed modules. */
interface NoIndexImportsOptions {
  /** The index modules a file may import, as paths relative to the root setting, like `index.ts`. */
  allow: readonly string[]
}

/** Returns the index modules the `allow` option lists. Throws for an entry that isn't an index module. */
const readAllowedModules = (context: Context): readonly string[] => {
  const [options]: readonly unknown[] = context.options
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion - oxlint checked the options against `meta.schema` and filled in `meta.defaultOptions`
  const { allow } = options as NoIndexImportsOptions
  // Check for index modules here, because a schema pattern's error would only show the regex.
  const notIndexModule = allow.find((modulePath) => !isIndexModule(modulePath))
  if (notIndexModule !== undefined) {
    throw new Error(
      `The ${context.id} option 'allow' must list index modules, like 'index.ts', but '${notIndexModule}' isn't one.`,
    )
  }
  return allow
}

export const noIndexImports = defineRule({
  meta: {
    type: "suggestion",
    docs: { description: "Forbid importing an index file, which is an entry point, unless the allow option lists it." },
    messages: {
      indexImport: "'{{module}}' is an entry point. Import from the module that declares what you need.",
    },
    schema: [
      {
        type: "object",
        properties: {
          allow: {
            description: "The index modules a file may import, as paths relative to the root setting, like `index.ts`.",
            type: "array",
            items: { type: "string", minLength: 1 },
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ allow: [] }],
  },
  create: (context) => {
    const allowedModules = readAllowedModules(context)
    const lintedModule = readLintedModule(context)
    // Skip test code, because a test may import the entry point to check the public API.
    if (lintedModule === undefined || lintedModule.isTestCode) return {}

    // Check type-only imports too, because a type imported through an entry point still hides where it's declared.
    return visitImports(context.filename, ({ node, importPath }) => {
      const importedModule = toModulePath(lintedModule.rootDirectory, importPath)
      if (importedModule === undefined || !isIndexModule(importedModule) || allowedModules.includes(importedModule))
        return
      context.report({ node, messageId: "indexImport", data: { module: importedModule } })
    })
  },
})
